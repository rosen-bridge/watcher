import { ObservationEntity } from '@rosen-bridge/abstract-observation-extractor';
import {
  Column,
  Entity,
  Relation,
  PrimaryGeneratedColumn,
  JoinColumn,
  OneToOne,
} from '@rosen-bridge/extended-typeorm';

enum TxStatus {
  TIMED_OUT = 'timeout',
  NOT_COMMITTED = 'not_committed',
  COMMITMENT_SENT = 'commitment_sent',
  COMMITTED = 'committed',
  REVEAL_SENT = 'reveal_sent',
  REVEALED = 'revealed',
}

const SortedTxStatus = [
  TxStatus.TIMED_OUT,
  TxStatus.NOT_COMMITTED,
  TxStatus.COMMITMENT_SENT,
  TxStatus.COMMITTED,
  TxStatus.REVEAL_SENT,
  TxStatus.REVEALED,
];

@Entity()
class ObservationStatusEntity {
  @PrimaryGeneratedColumn()
  id: number;

  @OneToOne('ObservationEntity', 'id', { onDelete: 'CASCADE' })
  @JoinColumn()
  observation: Relation<ObservationEntity>;

  @Column({
    type: 'simple-enum',
    enum: TxStatus,
  })
  status: TxStatus;
}

export { TxStatus, ObservationStatusEntity, SortedTxStatus };
