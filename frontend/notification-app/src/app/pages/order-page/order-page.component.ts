import { Component, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';
import { ApiService } from '../../core/api.service';
import { OrderDto } from '../../core/models';
import { UserService } from '../../core/user.service';

interface Product {
  name: string;
  price: number;
  emoji: string;
}

const PRODUCTS: Product[] = [
  { name: 'Mechanical Keyboard', price: 129.99, emoji: '⌨️' },
  { name: 'Quantum Headphones', price: 89.0, emoji: '🎧' },
  { name: '4K Webcam', price: 149.5, emoji: '📷' },
  { name: 'Ergonomic Mouse', price: 59.95, emoji: '🖱️' },
  { name: 'USB-C Dock', price: 199.0, emoji: '🔌' },
];

@Component({
  selector: 'app-order-page',
  standalone: true,
  templateUrl: './order-page.component.html',
  styleUrl: './order-page.component.scss',
})
export class OrderPageComponent {
  private readonly api = inject(ApiService);
  readonly users = inject(UserService);

  readonly products = PRODUCTS;
  readonly selectedProduct = signal<Product>(PRODUCTS[0]);
  readonly quantity = signal(1);
  readonly total = computed(() => this.selectedProduct().price * this.quantity());

  readonly placing = signal(false);
  readonly lastOrder = signal<OrderDto | null>(null);
  readonly orderError = signal(false);
  readonly sendingTest = signal(false);

  onProductChange(event: Event): void {
    const name = (event.target as HTMLSelectElement).value;
    const product = this.products.find((p) => p.name === name);
    if (product) {
      this.selectedProduct.set(product);
      this.lastOrder.set(null);
    }
  }

  step(delta: number): void {
    this.quantity.update((q) => Math.min(99, Math.max(1, q + delta)));
    this.lastOrder.set(null);
  }

  async placeOrder(): Promise<void> {
    if (this.placing()) {
      return;
    }
    this.placing.set(true);
    this.orderError.set(false);
    this.lastOrder.set(null);
    try {
      const order = await firstValueFrom(
        this.api.placeOrder({
          userId: this.users.selectedUser().id,
          productName: this.selectedProduct().name,
          quantity: this.quantity(),
          totalAmount: Math.round(this.total() * 100) / 100,
        }),
      );
      this.lastOrder.set(order);
    } catch {
      this.orderError.set(true);
    } finally {
      this.placing.set(false);
    }
  }

  async sendTestNotification(): Promise<void> {
    if (this.sendingTest()) {
      return;
    }
    this.sendingTest.set(true);
    try {
      await firstValueFrom(this.api.sendTestNotification(this.users.selectedUser().id));
    } catch {
      // The toast simply won't appear; the connection dot already signals API issues.
    } finally {
      this.sendingTest.set(false);
    }
  }
}
