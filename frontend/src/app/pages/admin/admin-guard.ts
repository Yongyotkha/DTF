import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { Accounts, roleHome } from '../../accounts';

export const adminGuard: CanActivateFn = () => {
  const accounts = inject(Accounts);
  const router = inject(Router);
  if (accounts.role === 'admin') return true;
  const home = accounts.role ? roleHome[accounts.role] : '/login';
  return router.createUrlTree([home]);
};
