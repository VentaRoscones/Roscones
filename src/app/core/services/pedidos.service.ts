import { Injectable, signal } from '@angular/core';
import { Pedido } from '../models/pedido.model';

const STORAGE_KEY = 'roscones_angular_v1';

@Injectable({ providedIn: 'root' })
export class PedidosService {
  pedidos = signal<Pedido[]>(this.cargar());

  private cargar(): Pedido[] {
    try { return JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]'); }
    catch { return []; }
  }

  private persistir() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(this.pedidos()));
  }

  agregar(p: Pedido) {
    this.pedidos.update(list => [p, ...list]);
    this.persistir();
  }

  actualizar(p: Pedido) {
    this.pedidos.update(list => list.map(x => x.id === p.id ? p : x));
    this.persistir();
  }

  eliminar(id: string) {
    this.pedidos.update(list => list.filter(x => x.id !== id));
    this.persistir();
  }

  vaciar() {
    this.pedidos.set([]);
    this.persistir();
  }
}
