
import { Injectable, signal } from '@angular/core';
import { Pedido } from '../models/pedido.model';

@Injectable({ providedIn: 'root' })
export class PedidosService {

  pedidos = signal<Pedido[]>([]);

  agregar(p: Pedido) {
    this.pedidos.update(lista => [p, ...lista]);
  }

  actualizar(p: Pedido) {
    this.pedidos.update(lista =>
      lista.map(x => x.id === p.id ? p : x)
    );
  }

  eliminar(id: string) {
    this.pedidos.update(lista =>
      lista.filter(x => x.id !== id)
    );
  }

  vaciar() {
    this.pedidos.set([]);
  }

  cargar(pedidos: Pedido[]) {
    this.pedidos.set(pedidos);
  }
}
