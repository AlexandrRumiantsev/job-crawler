import { Entity, Column, PrimaryColumn } from 'typeorm'

@Entity()
export class Vacancy {
  @PrimaryColumn({ type: 'integer' })
  id!: number;

  @Column({ type: 'text' })
  title!: string;

  @Column({ type: 'text' })
  city!: string;

  @Column({ type: 'integer', nullable: true })
  salaryFrom!: number | null;

  @Column({ type: 'text', nullable: true })
  description!: string | null;

  @Column({ type: 'text' })
  source!: string;

  @Column({ type: 'text' })
  url!: string;
}