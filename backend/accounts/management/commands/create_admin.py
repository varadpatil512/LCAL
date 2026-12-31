"""Management command to create or promote an LCAL admin user."""

from getpass import getpass
from django.core.management.base import BaseCommand, CommandError
from django.contrib.auth.password_validation import validate_password

from accounts.models import User


class Command(BaseCommand):
    help = 'Create or promote an LCAL admin user.'

    def add_arguments(self, parser):
        parser.add_argument('--email', required=True, help='Admin email address')
        parser.add_argument('--name', default='LCAL Admin', help='Display name')

    def handle(self, *args, **options):
        email = options['email'].strip().lower()
        name = options['name'].strip()

        existing = User.objects.filter(email=email).first()
        if existing:
            existing.role = User.ROLE_ADMIN
            existing.is_staff = True
            existing.is_superuser = True
            existing.save(update_fields=['role', 'is_staff', 'is_superuser', 'updated_at'])
            self.stdout.write(self.style.SUCCESS(f'Promoted existing user {email} to admin.'))
            return

        password = getpass('Password: ')
        confirm = getpass('Confirm password: ')
        if password != confirm:
            raise CommandError('Passwords do not match.')

        validate_password(password)
        User.objects.create_superuser(email=email, password=password, name=name)
        self.stdout.write(self.style.SUCCESS(f'Created admin user {email}.'))
