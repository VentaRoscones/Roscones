import { Injectable, signal } from '@angular/core';

const PIN_KEY = 'roscones_admin_pin';
const DEFAULT_PIN = '05032025';

@Injectable({ providedIn: 'root' })
export class AuthService {
  isAdmin = signal<boolean>(false);

  verificarPin(pin: string): boolean {
    const actual = localStorage.getItem(PIN_KEY) || DEFAULT_PIN;
    if (pin === actual) { this.isAdmin.set(true); return true; }
    return false;
  }

  cambiarPin(nuevo: string) {
    if (nuevo.length >= 4) localStorage.setItem(PIN_KEY, nuevo);
  }

  salir() { this.isAdmin.set(false); }
}
