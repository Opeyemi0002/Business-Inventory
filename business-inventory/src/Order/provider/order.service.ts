import {
  BadRequestException,
  ConflictException,
  HttpException,
  Injectable,
  InternalServerErrorException,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { UserService } from '../../user/provider/user.service';
import { CartService } from '../../cart/provider/cart.service';
import { InjectRepository } from '@nestjs/typeorm';
import { Order } from '../order.entity';
import { Repository } from 'typeorm';
import { User } from '../../user/user.entity';
import { Cart } from '../../cart/cart.entity';
import { Business } from '../../BusinessTemp/business.entity';
import { Product } from '../../product/product.entity';
import { CartItem } from '../../cart/cart-item.entity';
import { OrderItem } from '../OrderItem.entity';

@Injectable()
export class OrderService {
  private readonly logger = new Logger(OrderService.name);

  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    private readonly cartService: CartService,
    private readonly userService: UserService,
  ) {}

  async createOrder(userId: number) {
    try {
      await this.orderRepository.manager.transaction(async (manager) => {
        const users = manager.getRepository(User);
        const products = manager.getRepository(Product);
        const carts = manager.getRepository(Cart);
        const cartItems = manager.getRepository(CartItem);
        const orders = manager.getRepository(Order);
        const orderItems = manager.getRepository(OrderItem);

        const findUser = await users.findOne({
          where: { id: userId },
          lock: { mode: 'pessimistic_write' },
        });

        if (!findUser) {
          throw new NotFoundException('User not found');
        }
        const findCart = await carts.findOne({
          where: { user: { id: userId } },
          relations: { items: { product: { business: true } } },
        });

        if (!findCart) {
          throw new NotFoundException('Cart not found');
        }
        if (findCart.items.length === 0) {
          throw new BadRequestException('Cart is empty');
        }

        const toMinorInt = (price: string) => {
          const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(price);

          if (!match) {
            throw new ConflictException('This is an invalid price format');
          }
          const decimal = (match[2] ?? '').padEnd(2, '0');

          const result = BigInt(match[1]) * 100n + BigInt(decimal);
          return result;
        };

        const formatAmount = (amount: bigint): string => {
          const whole = amount.toString().padStart(3, '0');

          return `${whole.slice(0, -2)}.${whole.slice(-2)}`;
        };
        type orderGroup = {
          business: Business;
          total: bigint;
          item: {
            product: Product;
            quantity: number;
          }[];
        };

        const businessGroups = new Map<number, orderGroup>();

        for (const item of findCart.items) {
          if (!item.product) {
            throw new NotFoundException(
              `A product in your cart is no longer available`,
            );
          }
        }
        const sortedItems = [...findCart.items].sort(
          (a, b) => a.product.id - b.product.id,
        );

        for (const item of sortedItems) {
          if (!Number.isInteger(item.quantity) || item.quantity <= 0) {
            throw new BadRequestException('Invalid cart quantity');
          }
          const product = await products
            .createQueryBuilder('product')
            .innerJoinAndSelect('product.business', 'Business')
            .where('product.id= :productId', { productId: item.product.id })
            .setLock('pessimistic_write', undefined, ['product'])
            .getOne();
        }
      });
    } catch (err) {
      if (err instanceof HttpException) {
        throw err;
      }
      this.logger.error(
        'Error creating order',
        err instanceof Error ? err.stack : undefined,
      );
      throw new InternalServerErrorException('Internal server error');
    }
  }
}
