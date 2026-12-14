import { Module } from '@nestjs/common';
import { RabbitMQHealthIndicator } from './rabbitmq.health-indicator.js';

@Module({
    providers: [RabbitMQHealthIndicator],
})
export class HealthModule { }
