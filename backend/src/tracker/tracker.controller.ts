import { Controller, Get, Post, Body, Param, Delete, Put, HttpStatus, HttpCode } from '@nestjs/common';
import { TrackerService, OrderDetails } from './tracker.service';

@Controller('api/tracker/orders')
export class TrackerController {
  constructor(private readonly trackerService: TrackerService) {}

  @Get()
  getAllOrders(): OrderDetails[] {
    return this.trackerService.getOrders();
  }

  @Get(':id')
  getOrderById(@Param('id') id: string): OrderDetails | { message: string } {
    const order = this.trackerService.getOrder(id);
    if (!order) {
      return { message: `Order with ID ${id} not found` };
    }
    return order;
  }

  @Post()
  createOrder(@Body() order: OrderDetails): OrderDetails {
    return this.trackerService.saveOrder(order);
  }

  @Put(':id')
  updateOrder(@Param('id') id: string, @Body() order: Partial<OrderDetails>): OrderDetails | { message: string } {
    const existing = this.trackerService.getOrder(id);
    if (!existing) {
      return { message: `Order with ID ${id} not found` };
    }
    const updatedOrder = { ...existing, ...order } as OrderDetails;
    return this.trackerService.saveOrder(updatedOrder);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteOrder(@Param('id') id: string) {
    this.trackerService.deleteOrder(id);
  }
}
