import { NestFactory } from '@nestjs/core';
import { MicroserviceOptions, Transport } from '@nestjs/microservices';
import { AppModule } from './app.module';
import { join } from 'path';

async function bootstrap() {
  const app = await NestFactory.createMicroservice<MicroserviceOptions>(
    AppModule,
    {
      transport: Transport.GRPC,
      options: {
        package: 'user',
        protoPath: join(process.cwd(), 'user.proto'),
        url: '0.0.0.0:50051',
        loader: {
          keepCase: true,
        },
      },
    },
  );
  await app.listen();
  console.log('gRPC User Microservice is running on port 50051');
}
bootstrap();
