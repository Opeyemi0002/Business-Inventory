import { Controller, Post, Req } from '@nestjs/common';
import { OrderService } from './provider/order.service';
import type { Request } from 'express';
import { USER_KEY } from '../auth/constants/user.constant';

@Controller('order')
export class OrderController {
  constructor(private readonly orderService: OrderService) {}

  @Post('create')
  async createOrderFromCart(
    @Req() req: Request & { [USER_KEY]: { sub: number } },
  ) {
    const userId = req[USER_KEY].sub;

    return this.orderService.createOrder(userId);
  }
}
