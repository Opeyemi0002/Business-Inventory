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
        const carts = manager.getRepository(Cart);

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
