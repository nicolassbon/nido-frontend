import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';

export const SKELETON_SHAPE = {
  RECT: 'rect',
  CIRCLE: 'circle',
} as const;

export type SkeletonShape = (typeof SKELETON_SHAPE)[keyof typeof SKELETON_SHAPE];

/**
 * Shared loading placeholder. One instance announces itself as a busy status
 * (sr-only label); pass `label=""` for purely decorative extra blocks inside a
 * region that already has a labelled skeleton.
 */
@Component({
  selector: 'app-skeleton',
  changeDetection: ChangeDetectionStrategy.OnPush,
  host: {
    '[attr.role]': 'announced() ? "status" : null',
    '[attr.aria-busy]': 'announced() ? "true" : null',
    '[attr.aria-hidden]': 'announced() ? null : "true"',
  },
  template: `
    @if (announced()) {
      <span class="sr-only">{{ label() }}</span>
    }
    @for (line of lineIndexes(); track line) {
      <span
        class="skeleton-bar"
        [class.skeleton-bar--circle]="shape() === 'circle'"
        [style.height]="height()"
        [style.width]="width()"
        aria-hidden="true"
      ></span>
    }
  `,
  styleUrl: './skeleton.scss',
})
export class Skeleton {
  readonly lines = input(1);
  readonly height = input('1rem');
  readonly width = input('100%');
  readonly shape = input<SkeletonShape>(SKELETON_SHAPE.RECT);
  readonly label = input('Cargando…');

  protected readonly announced = computed(() => this.label().length > 0);
  protected readonly lineIndexes = computed(() =>
    Array.from({ length: Math.max(1, this.lines()) }, (_, index) => index),
  );
}
