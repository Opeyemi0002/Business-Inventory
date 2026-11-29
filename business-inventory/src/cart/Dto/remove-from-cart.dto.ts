import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Min } from 'class-validator';

export class RemoveFromCartDto {
  @ApiProperty({
    description:
      'The approved product id removed from the signed-in user’s cart',
    example: 1,
  })
  @IsInt()
  @Min(1)
  productId: number;

  @ApiProperty({
    description: 'How many units of the product to remove',
    example: 2,
  })
  @IsInt()
  @Min(1)
  quantity: number;
}
