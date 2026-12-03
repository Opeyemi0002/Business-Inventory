import { IsInt, IsNotEmpty, IsPositive } from 'class-validator';

export class BusinessProductParamDto {
  @IsNotEmpty()
  @IsInt()
  @IsPositive()
  businessId: number;

  @IsNotEmpty()
  @IsInt()
  @IsPositive()
  productId: number;
}
