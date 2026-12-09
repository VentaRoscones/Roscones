import { Component, signal } from '@angular/core';

interface ToastMsg { id: number; texto: string; tipo: 'exito' | 'error'; }

@Component({
  selector: 'app-toast',
  standalone: true,
  template: `
    <div class="fixed bottom-5 right-5 z-50 flex flex-col gap-2 pointer-events-none">
      @for (t of toasts(); track t.id) {
        <div class="pointer-events-auto flex items-center gap-2.5 px-4 py-3 rounded-xl shadow-lg text-sm font-medium text-white"
             [class.bg-bosque-800]="t.tipo === 'exito'"
             [class.bg-rose-600]="t.tipo === 'error'">
          <i [attr.data-lucide]="t.tipo === 'error' ? 'alert-circle' : 'check-circle'" class="w-4 h-4"></i>
          <span>{{ t.texto }}</span>
        </div>
      }
    </div>
  `
})
export class ToastComponent {
  toasts = signal<ToastMsg[]>([]);
  private counter = 0;

  mostrar(texto: string, tipo: 'exito' | 'error' = 'exito') {
    const id = ++this.counter;
    this.toasts.update(list => [...list, { id, texto, tipo }]);
    setTimeout(() => this.toasts.update(list => list.filter(t => t.id !== id)), 3200);
    setTimeout(() => (window as any).lucide?.createIcons(), 50);
  }
}
