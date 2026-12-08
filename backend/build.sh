set -o errexit

# 1. Install dependencies
pip install -r requirements.txt

# 2. Collect static files
python manage.py collectstatic --no-input

# 3. Apply database migrations
python manage.py migrate

# 4. Create or update Django Site record
python manage.py shell -c "import os; from django.contrib.sites.models import Site; domain=os.environ.get('RENDER_EXTERNAL_HOSTNAME', 'groomnet.shop'); Site.objects.update_or_create(id=1, defaults={'domain': domain, 'name': 'GroomNet'})"

# 5. Create Superuser
python manage.py createsuperuser --no-input || true