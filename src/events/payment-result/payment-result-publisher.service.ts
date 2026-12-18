import { Injectable, Logger } from '@nestjs/common';
import { Payment } from '../../payments/payment.entity.js';
import { RabbitmqService } from '../rabbitmq/rabbitmq.service.js';
import { PaymentResultMessage } from './payment-result.interface.js';


@Injectable()
export class PaymentResultPublisherService {
  private readonly logger = new Logger(PaymentResultPublisherService.name);

  private readonly exchange = 'payments';
  private readonly routingKey = 'payment.result';

  constructor(private readonly rabbitmqService: RabbitmqService) { }

  async publishPaymentResult(payment: Payment): Promise<void> {
    const message: PaymentResultMessage = {
      orderId: payment.orderId,
      status: payment.status as 'approved' | 'rejected',
      transactionId: payment.transactionId!,
      rejectionReason: payment.rejectionReason,
      processedAt: payment.processedAt!.toISOString(),
    };

    await this.rabbitmqService.publishMessage(
      this.exchange,
      this.routingKey,
      message,
    );

    this.logger.log(
      `📤 Payment result published: orderId=${message.orderId}, status=${message.status}`,
    );
  }
}
