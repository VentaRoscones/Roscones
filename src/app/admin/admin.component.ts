import { Component, inject, signal, computed, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { PedidosService } from '../core/services/pedidos.service';
import { AuthService } from '../core/services/auth.service';
import { SupabaseService } from '../core/services/supabase.service';
import { ToastComponent } from '../shared/toast/toast.component';
import { Pedido, RELLENOS_ESTANDAR } from '../core/models/pedido.model';

@Component({
  selector: 'app-admin',
  standalone: true,
  imports: [CommonModule, FormsModule, ToastComponent],
  templateUrl: './admin.component.html',
  styleUrls: ['./admin.component.css']
})
export class AdminComponent implements OnInit {
  private pedidosSvc = inject(PedidosService);
  private authSvc = inject(AuthService);
  private sb = inject(SupabaseService);

  autenticado = this.authSvc.isAdmin;
  pedidos = this.pedidosSvc.pedidos;

  pinInput = '';
  errorPin = false;

  filtroTexto = '';
  filtroTamano = '';
  filtroRelleno = '';
  filtroEstado = '';

  pedidosFiltrados = computed(() => {
    return this.pedidos().filter(p => {
      const t = this.filtroTexto.toLowerCase().trim();
      const okTexto = !t || p.nombre.toLowerCase().includes(t) || p.contacto.toLowerCase().includes(t);
      const okTam = !this.filtroTamano || p.tamano === this.filtroTamano;
      let okRel = true;
      if (this.filtroRelleno === 'OTROS') okRel = !RELLENOS_ESTANDAR.includes(p.relleno);
      else if (this.filtroRelleno) okRel = p.relleno === this.filtroRelleno;
      const okEst = !this.filtroEstado || (this.filtroEstado === 'recogido' ? p.recogido : !p.recogido);
      return okTexto && okTam && okRel && okEst;
    });
  });

  totales = computed(() => {
    const list = this.pedidos();
    const total = list.length;
    const ingresos = list.reduce((a, p) => a + p.precio, 0);
    const recogidos = list.filter(p => p.recogido).length;
    return {
      total, ingresos, recogidos, pendientes: total - recogidos,
      pequenos: list.filter(p => p.tamano === 'Pequeño').length,
      grandes: list.filter(p => p.tamano === 'Grande').length,
      ticketMedio: total ? ingresos / total : 0
    };
  });

  // modal edición
  editando = signal<Pedido | null>(null);
  editTemp = signal<Pedido | null>(null);

  // modal producción
  mostrarProduccion = signal(false);

  // Descarga automática de pedidos al entrar al panel (BLINDADO CON TRY/CATCH)
  async ngOnInit() {
    try {
      if (this.sb.configurado) {
        const pedidosNube = await this.sb.listar();
        if (pedidosNube && pedidosNube.length > 0) {
          pedidosNube.forEach(p => this.pedidosSvc.actualizar(p));
        }
      }
    } catch (error) {
      console.warn('No se pudo conectar con Supabase al cargar el panel. Usando datos locales.', error);
    }
  }

  formatear(v: number) { return new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' }).format(v || 0); }

  login(toast: ToastComponent) {
    if (this.authSvc.verificarPin(this.pinInput)) {
      this.errorPin = false;
      toast.mostrar('Bienvenida al panel');
      // Recargamos pedidos al hacer login
      this.ngOnInit();
    }
    else { this.errorPin = true; }
  }

  salir() { this.authSvc.salir(); }

  async toggleRecogido(p: Pedido) {
    const actualizado = { ...p, recogido: !p.recogido };
    this.pedidosSvc.actualizar(actualizado);
    if (this.sb.configurado) {
      try { await this.sb.upsert(actualizado); } catch (e) { console.warn(e); }
    }
  }

  abrirEditar(p: Pedido) { this.editando.set(p); this.editTemp.set({ ...p }); }
  cerrarEditar() { this.editando.set(null); this.editTemp.set(null); }

  async guardarEdicion(toast: ToastComponent) {
    const e = this.editTemp();
    if (!e) return;
    this.pedidosSvc.actualizar(e);
    if (this.sb.configurado) {
      try { await this.sb.upsert(e); } catch (error) { console.warn(error); }
    }
    toast.mostrar('Encargo actualizado');
    this.cerrarEditar();
  }

  async eliminar(p: Pedido, toast: ToastComponent) {
    if (!confirm(`¿Eliminar el pedido de "${p.nombre}"?`)) return;
    this.pedidosSvc.eliminar(p.id);
    if (this.sb.configurado) {
      try { await this.sb.borrar(p.id); } catch (error) { console.warn(error); }
    }
    toast.mostrar('Encargo eliminado');
  }

  vaciarTodo(toast: ToastComponent) {
    if (!confirm('¿Vaciar TODOS los pedidos? Exporta el CSV antes si lo necesitas.')) return;
    this.pedidosSvc.vaciar();
    toast.mostrar('Todos los pedidos eliminados');
  }

  limpiarFiltros() { this.filtroTexto = ''; this.filtroTamano = ''; this.filtroRelleno = ''; this.filtroEstado = ''; }

  exportarCSV() {
    const cab = ['Nombre y apellidos','Contacto','Tamaño','Relleno','Precio','Recogida'];
    const esc = (v: any) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? `"${s.replace(/"/g,'""')}"` : s; };
    const filas = this.pedidos().map(p => [p.nombre,p.contacto,p.tamano,p.relleno,p.precio.toFixed(2),p.recogida].map(esc).join(','));
    const csv = '\uFEFF' + [cab.join(','), ...filas].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob); a.download = 'Venta_de_Roscones.csv'; a.click();
  }

  toggleProduccion() { this.mostrarProduccion.update(v => !v); }

  produccion = computed(() => {
    const map = new Map<string, { total: number; pendientes: number }>();
    for (const p of this.pedidos()) {
      const k = `${p.tamano} — ${p.relleno}`;
      const cur = map.get(k) || { total: 0, pendientes: 0 };
      cur.total++; if (!p.recogido) cur.pendientes++;
      map.set(k, cur);
    }
    return Array.from(map.entries()).sort((a,b) => b[1].total - a[1].total);
  });
}
