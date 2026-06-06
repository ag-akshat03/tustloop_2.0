import { Injectable } from '@nestjs/common';
import * as fs from 'fs';
import * as path from 'path';

export interface OrderDetails {
  platform: 'AMAZON' | 'FLIPKART' | 'MYNTRA' | 'MEESHO' | 'UNKNOWN';
  orderId: string;
  productName: string;
  price: number;
  status: 'PLACED' | 'SHIPPED' | 'OUT_FOR_DELIVERY' | 'DELIVERED' | 'DELAYED';
  currentLocation: string;
  estimatedDelivery: string;
  carrier: string;
  trackingHistory: Array<{
    timestamp: string;
    location: string;
    description: string;
  }>;
}

@Injectable()
export class TrackerService {
  private dbPath = path.join(__dirname, '..', 'orders_db.json');
  private orders: Record<string, OrderDetails> = {};

  constructor() {
    this.loadDatabase();
  }

  private loadDatabase() {
    try {
      if (fs.existsSync(this.dbPath)) {
        const data = fs.readFileSync(this.dbPath, 'utf8');
        this.orders = JSON.parse(data);
      } else {
        this.seedMockData();
      }
    } catch (error) {
      console.error('Failed to load orders database, using default seed:', error);
      this.seedMockData();
    }
  }

  private saveDatabase() {
    try {
      // Ensure directory exists
      const dir = path.dirname(this.dbPath);
      if (!fs.existsSync(dir)) {
        fs.mkdirSync(dir, { recursive: true });
      }
      fs.writeFileSync(this.dbPath, JSON.stringify(this.orders, null, 2), 'utf8');
    } catch (error) {
      console.error('Failed to save orders database:', error);
    }
  }

  private seedMockData() {
    this.orders = {
      'AMZ-40392': {
        platform: 'AMAZON',
        orderId: 'AMZ-40392',
        productName: 'Sony WH-1000XM5 Wireless Headphones',
        price: 29999,
        status: 'SHIPPED',
        currentLocation: 'Mumbai Hub',
        estimatedDelivery: new Date(Date.now() + 2 * 24 * 60 * 60 * 1000).toISOString(),
        carrier: 'Amazon Logistics',
        trackingHistory: [
          { timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), location: 'Seller Facility (Bengaluru)', description: 'Order packed and handed over to carrier.' },
          { timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), location: 'Bengaluru Sort Facility', description: 'In transit to destination.' },
          { timestamp: new Date().toISOString(), location: 'Mumbai Hub', description: 'Arrived at transit hub.' }
        ]
      },
      'FK-88291': {
        platform: 'FLIPKART',
        orderId: 'FK-88291',
        productName: 'Nothing Phone (2a) 5G',
        price: 23999,
        status: 'DELAYED',
        currentLocation: 'Delhi Hub',
        estimatedDelivery: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), // Estimated yesterday
        carrier: 'Delhivery',
        trackingHistory: [
          { timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), location: 'Gurugram Warehouse', description: 'Order dispatched.' },
          { timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), location: 'Delhi Hub', description: 'Stuck due to local weather restrictions.' }
        ]
      },
      'ME_9921': {
        platform: 'MEESHO',
        orderId: 'ME_9921',
        productName: 'Handloom Cotton Saree',
        price: 850,
        status: 'OUT_FOR_DELIVERY',
        currentLocation: 'Kolkata Local Hub',
        estimatedDelivery: new Date().toISOString(), // Today
        carrier: 'Shadowfax',
        trackingHistory: [
          { timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), location: 'Surat Dispatch Center', description: 'Shipped.' },
          { timestamp: new Date(Date.now() - 1 * 24 * 60 * 60 * 1000).toISOString(), location: 'Kolkata Sorting Yard', description: 'Processed.' },
          { timestamp: new Date().toISOString(), location: 'Kolkata Local Hub', description: 'Out for delivery. Courier executive: Ramesh Kumar (+919876543210).' }
        ]
      },
      'MYN-77102': {
        platform: 'MYNTRA',
        orderId: 'MYN-77102',
        productName: 'Nike Air Max Sneakers',
        price: 8995,
        status: 'DELIVERED',
        currentLocation: 'Pune Hub',
        estimatedDelivery: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
        carrier: 'BlueDart',
        trackingHistory: [
          { timestamp: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), location: 'Chennai Warehouse', description: 'Dispatched.' },
          { timestamp: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), location: 'Pune Sorting Facility', description: 'Arrived.' },
          { timestamp: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), location: 'Customer Residence (Pune)', description: 'Delivered. Received by: self.' }
        ]
      }
    };
    this.saveDatabase();
  }

  getOrders(): OrderDetails[] {
    return Object.values(this.orders);
  }

  getOrder(orderId: string): OrderDetails | null {
    return this.orders[orderId] || null;
  }

  saveOrder(order: OrderDetails): OrderDetails {
    this.orders[order.orderId] = order;
    this.saveDatabase();
    return order;
  }

  deleteOrder(orderId: string): boolean {
    if (this.orders[orderId]) {
      delete this.orders[orderId];
      this.saveDatabase();
      return true;
    }
    return false;
  }
}
