import { Component, OnDestroy, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Posicao } from '../posicao';

const TAMANHO = 20;

@Component({
  selector: 'app-cobrinha',
  imports: [FormsModule],
  templateUrl: './cobrinha.html',
  styleUrl: './cobrinha.css',
  host: {
    '(window:keydown)': 'trocarDirecao($event)',
  },
})
export class Cobrinha implements OnDestroy {
  linhas = Array.from({ length: TAMANHO }, (_, i) => i);
  colunas = Array.from({ length: TAMANHO }, (_, i) => i);

  cobra = signal<Posicao[]>([]);
  comida = signal<Posicao>({ linha: 5, coluna: 5 });
  pontuacao = signal(0);
  recorde = signal(0);
  estado = signal<'parado' | 'jogando' | 'fim'>('parado');

  // tempo entre um passo e outro, em milissegundos
  velocidade = 150;

  private direcao: Posicao = { linha: 0, coluna: 1 };
  private proximaDirecao: Posicao = { linha: 0, coluna: 1 };
  private timer?: number;

  comecar() {
    this.cobra.set([
      { linha: 10, coluna: 6 },
      { linha: 10, coluna: 5 },
      { linha: 10, coluna: 4 },
    ]);
    this.direcao = { linha: 0, coluna: 1 };
    this.proximaDirecao = { linha: 0, coluna: 1 };
    this.pontuacao.set(0);
    this.sortearComida();
    this.estado.set('jogando');

    this.timer = setInterval(() => this.andar(), this.velocidade);
  }

  trocarDirecao(evento: KeyboardEvent) {
    if (this.estado() !== 'jogando') {
      return;
    }

    let nova: Posicao;
    switch (evento.key) {
      case 'ArrowUp':
        nova = { linha: -1, coluna: 0 };
        break;
      case 'ArrowDown':
        nova = { linha: 1, coluna: 0 };
        break;
      case 'ArrowLeft':
        nova = { linha: 0, coluna: -1 };
        break;
      case 'ArrowRight':
        nova = { linha: 0, coluna: 1 };
        break;
      default:
        return;
    }
    evento.preventDefault();

    // a cobra não pode voltar para cima dela mesma
    if (nova.linha !== -this.direcao.linha || nova.coluna !== -this.direcao.coluna) {
      this.proximaDirecao = nova;
    }
  }

  andar() {
    this.direcao = this.proximaDirecao;
    const cabeca = this.cobra()[0];
    const novaCabeca = {
      linha: cabeca.linha + this.direcao.linha,
      coluna: cabeca.coluna + this.direcao.coluna,
    };

    if (this.bateu(novaCabeca)) {
      this.terminar();
      return;
    }

    const corpo = [novaCabeca, ...this.cobra()];
    if (this.mesmaPosicao(novaCabeca, this.comida())) {
      this.pontuacao.update((p) => p + 10);
      this.cobra.set(corpo);
      this.sortearComida();
    } else {
      corpo.pop();
      this.cobra.set(corpo);
    }
  }

  bateu(posicao: Posicao): boolean {
    const foraDoTabuleiro =
      posicao.linha < 0 ||
      posicao.linha >= TAMANHO ||
      posicao.coluna < 0 ||
      posicao.coluna >= TAMANHO;
    const noCorpo = this.cobra().some((parte) => this.mesmaPosicao(parte, posicao));
    return foraDoTabuleiro || noCorpo;
  }

  sortearComida() {
    let posicao: Posicao;
    do {
      posicao = {
        linha: Math.floor(Math.random() * TAMANHO),
        coluna: Math.floor(Math.random() * TAMANHO),
      };
    } while (this.cobra().some((parte) => this.mesmaPosicao(parte, posicao)));
    this.comida.set(posicao);
  }

  terminar() {
    clearInterval(this.timer);
    this.estado.set('fim');
    if (this.pontuacao() > this.recorde()) {
      this.recorde.set(this.pontuacao());
    }
  }

  mesmaPosicao(a: Posicao, b: Posicao): boolean {
    return a.linha === b.linha && a.coluna === b.coluna;
  }

  classeDaCasa(linha: number, coluna: number): string {
    const posicao = { linha, coluna };
    const indice = this.cobra().findIndex((parte) => this.mesmaPosicao(parte, posicao));
    if (indice === 0) {
      return 'cabeca';
    }
    if (indice > 0) {
      return 'corpo';
    }
    if (this.estado() !== 'parado' && this.mesmaPosicao(this.comida(), posicao)) {
      return 'comida';
    }
    return '';
  }

  ngOnDestroy() {
    clearInterval(this.timer);
  }
}
