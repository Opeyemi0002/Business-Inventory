import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Post,
  Req,
} from '@nestjs/common';
import { CartService } from './provider/cart.service';
import type { Request } from 'express';
import { USER_KEY } from '../auth/constants/user.constant';
import { AddToCartDto } from './Dto/add-to-cart.dto';
import { RemoveFromCartDto } from './Dto/remove-from-cart.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  @Post('add-items')
  async addProductToCart(
    @Req() request: Request & { [USER_KEY]: { sub: number } },
    @Body()
    addToCartDto: AddToCartDto,
  ) {
    const userId = request[USER_KEY].sub;
    return this.cartService.addToCart(userId, addToCartDto);
  }

  @Get('view-cart')
  async viewYourCart(
    @Req() request: Request & { [USER_KEY]: { sub: number } },
  ) {
    const userId = request[USER_KEY].sub;

    return await this.cartService.viewCart(userId);
  }

  @Delete('remove-item')
  async removeProductfromCart(
    @Body() removeFromCartDto: RemoveFromCartDto,
    @Req() request: Request & { [USER_KEY]: { sub: number } },
  ) {
    const userId = request[USER_KEY].sub;
    return this.cartService.removeFromCart(userId, removeFromCartDto);
  }
}
