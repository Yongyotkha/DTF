import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Locale } from '../../locale/locale';
import { TopHeader } from '../../top-header/top-header';
import { registerCopy } from './register-i18n';

type RegisterCard = {
  kind: 'corporate' | 'individual' | 'association';
  titleKey: 'corporateTitle' | 'individualTitle' | 'associationTitle';
  bodyKey: 'corporateBody' | 'individualBody' | 'associationBody';
  actionKey: 'corporateAction' | 'individualAction' | 'associationAction';
  icon: string;
};

@Component({
  selector: 'app-register-page',
  imports: [TopHeader, RouterLink],
  templateUrl: './register-page.html',
  styleUrl: './register-page.css',
})
export class RegisterPage {
  private readonly locale = inject(Locale);

  protected readonly cards: RegisterCard[] = [
    {
      kind: 'corporate',
      titleKey: 'corporateTitle',
      bodyKey: 'corporateBody',
      actionKey: 'corporateAction',
      icon: 'assets/auth/icon-corporate.svg',
    },
    {
      kind: 'individual',
      titleKey: 'individualTitle',
      bodyKey: 'individualBody',
      actionKey: 'individualAction',
      icon: 'assets/auth/icon-individual.svg',
    },
    {
      kind: 'association',
      titleKey: 'associationTitle',
      bodyKey: 'associationBody',
      actionKey: 'associationAction',
      icon: 'assets/auth/icon-association.svg',
    },
  ];

  protected t(key: Parameters<typeof registerCopy>[1]): string {
    return registerCopy(this.locale.lang(), key);
  }
}
