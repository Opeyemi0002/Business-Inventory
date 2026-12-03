import { ApiProperty } from '@nestjs/swagger';
import { IsInt, IsPositive } from 'class-validator';

export class ProductQuantityDto {
  @ApiProperty()
  @IsInt()
  @IsPositive()
  quantity: number;
}
