import { Module } from '@nestjs/common';
import { OrderController } from './order.controller';
import { OrderService } from './provider/order.service';
import { UserModule } from '../user/user.module';
import { TypeOrmModule } from '@nestjs/typeorm';
import { Order } from './order.entity';
import { OrderItem } from './OrderItem.entity';
import { CartModule } from '../cart/cart.module';
import { User } from '../user/user.entity';
import { Cart } from '../cart/cart.entity';

@Module({
  imports: [
    TypeOrmModule.forFeature([Order, OrderItem, User, Cart]),
    UserModule,
    CartModule,
  ],
  controllers: [OrderController],
  providers: [OrderService],
  exports: [],
})
export class OrderModule {}
