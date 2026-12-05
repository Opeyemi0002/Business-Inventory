import {
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
  UnprocessableEntityException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Cart } from '../cart.entity';
import { Repository } from 'typeorm';
import { User } from '../../user/user.entity';
import { CartItem } from '../cart-item.entity';
import { AddToCartDto } from '../Dto/add-to-cart.dto';
import { Product } from '../../product/product.entity';
import { RemoveFromCartDto } from '../Dto/remove-from-cart.dto';
import { UserService } from '../../user/provider/user.service';

@Injectable()
export class CartService {
  private readonly logger = new Logger(CartService.name);
  constructor(
    private readonly userService: UserService,
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
  ) {}

  async addToCart(userId: number, addToCartDto: AddToCartDto) {
    try {
      const cartItem = await this.cartRepository.manager.transaction(
        async (manager) => {
          const users = manager.getRepository(User);

          const products = manager.getRepository(Product);

          const carts = manager.getRepository(Cart);

          const cartItems = manager.getRepository(CartItem);

          const user = await users.findOne({
            where: { id: userId },
            lock: { mode: 'pessimistic_write' },
          });
          if (!user) {
            throw new NotFoundException('User not found');
          }
          const product = await products.findOne({
            where: { id: addToCartDto.productId, approval: true },
          });
          if (!product) {
            throw new NotFoundException('Product not found');
          }
          let cart = await carts.findOne({
            where: { user: { id: user.id } },
          });

          if (!cart) {
            cart = await carts.save(
              carts.create({
                user,
              }),
            );
          }

          let existingCartItem = await cartItems.findOne({
            where: {
              cart: { id: cart.id },
              product: { id: product.id, approval: true },
            },
          });

          if (!existingCartItem) {
            if (addToCartDto.quantity > product.stock) {
              throw new UnprocessableEntityException(
                'The required quantity cannot be processed',
              );
            }
            const newCartItem = await cartItems.save(
              cartItems.create({
                quantity: addToCartDto.quantity,
                cart: { id: cart.id },
                product: { id: product.id },
                unitPrice: product.price,
              }),
            );
            await carts.save({
              id: cart.id,
              lastActivityAt: new Date(),
            });

            return newCartItem;
          }
          const newQuantity = existingCartItem.quantity + addToCartDto.quantity;

          if (newQuantity > product.stock) {
            throw new UnprocessableEntityException(
              'The required quantity cannot be processed',
            );
          }
          existingCartItem = await cartItems.save({
            id: existingCartItem.id,
            quantity: newQuantity,
            unitPrice: product.price,
          });
          await carts.save({
            id: cart.id,
            lastActivityAt: new Date(),
          });
          return existingCartItem;
        },
      );

      return {
        status: 'success',
        message: 'CartItem added successfully',
        data: cartItem,
      };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(
        'Error adding to cart',
        err instanceof Error ? err.stack : undefined,
      );
      throw new InternalServerErrorException('Internal server error');
    }
  }

  async removeFromCart(userId: number, removeFromCartDto: RemoveFromCartDto) {
    try {
      await this.cartRepository.manager.transaction(async (manager) => {
        const users = manager.getRepository(User);
        const carts = manager.getRepository(Cart);
        const cartItems = manager.getRepository(CartItem);

        const findUser = await users.findOne({
          where: { id: userId },
          lock: { mode: 'pessimistic_write' },
        });
        if (!findUser) {
          throw new NotFoundException('User not found');
        }
        const findCart = await carts.findOne({
          where: { user: { id: userId } },
        });
        if (!findCart) {
          throw new NotFoundException('Cart not found');
        }

        const findCartItem = await cartItems.findOne({
          where: {
            cart: { id: findCart.id },
            product: { id: removeFromCartDto.productId },
          },
        });
        if (!findCartItem) {
          throw new NotFoundException('Product not found in the cart');
        }

        if (removeFromCartDto.quantity > findCartItem.quantity) {
          throw new ConflictException(
            `Please check again, maximum quantity that can be removed is ${findCartItem.quantity}`,
          );
        }

        await carts.save({
          id: findCart.id,
          lastActivityAt: new Date(),
        });
        if (removeFromCartDto.quantity === findCartItem.quantity) {
          await cartItems.delete(findCartItem.id);
          return;
        }
        const newQuantity = findCartItem.quantity - removeFromCartDto.quantity;

        await cartItems.save({
          id: findCartItem.id,
          quantity: newQuantity,
        });
      });

      return {
        status: 'success',
        message: 'product removed succesfully',
      };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(
        'error removing product from cart',
        err instanceof Error ? err.stack : undefined,
      );
      throw new InternalServerErrorException('Internal server error');
    }
  }
  async viewCart(userId: number) {
    try {
      const findUser = await this.userService.findById(userId);
      if (!findUser) {
        throw new NotFoundException('User not found');
      }
      const findCart = await this.cartRepository.findOne({
        where: { user: { id: userId } },
        relations: { items: { product: true } },
      });

      if (!findCart) {
        throw new NotFoundException('Cart not found');
      }
      return {
        status: 'success',
        data: findCart,
      };
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(
        'error finding the cart',
        err instanceof Error ? err.stack : undefined,
      );
      throw new InternalServerErrorException('Internal server error');
    }
  }
}
