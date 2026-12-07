import { OneToOne, PrimaryGeneratedColumn } from 'typeorm';
import { OrderItem } from './OrderItem.entity';
import { User } from '../user/user.entity';

@Entity()
export class Order {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne(() => User, (user) => user.order)
  user: User;

  business: Business;

  items: OrderItem[];

  status: boolean;

  @CreateDateColumn()
  createdAt: Date;

  @DeleteDateColumn()
  updatedAt: Date;
}
