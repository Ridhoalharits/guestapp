# Deploy to AWS EC2

## Prerequisites

- AWS account with an EC2 instance (Ubuntu 22.04 LTS recommended, t3.small or larger)
- A domain or the EC2 public IP/DNS
- Your Supabase project URL and anon key

---

## 1. Launch EC2 Instance

1. Go to **EC2 → Launch Instance**
2. Choose **Ubuntu Server 22.04 LTS**
3. Instance type: **t3.small** (minimum — t3.micro may OOM during build)
4. Create or select a key pair (save the `.pem` file)
5. Security Group — open these inbound ports:
   | Port | Protocol | Source     | Purpose        |
   |------|----------|------------|----------------|
   | 22   | TCP      | Your IP    | SSH            |
   | 80   | TCP      | 0.0.0.0/0  | HTTP           |
   | 443  | TCP      | 0.0.0.0/0  | HTTPS          |
   | 3000 | TCP      | 0.0.0.0/0  | App (optional) |
6. Launch the instance and note its **Public IPv4 / DNS**

---

## 2. SSH into the Instance

```bash
chmod 400 your-key.pem
ssh -i your-key.pem ubuntu@<YOUR_EC2_PUBLIC_IP>
```

---

## 3. Install Docker & Docker Compose

```bash
# Update packages
sudo apt-get update && sudo apt-get upgrade -y

# Install Docker
curl -fsSL https://get.docker.com | sudo sh

# Add your user to the docker group (so you don't need sudo)
sudo usermod -aG docker ubuntu

# Apply group change without re-login
newgrp docker

# Verify
docker --version
docker compose version
```

---

## 4. Copy Your Project to the Server

**Option A — Git (recommended)**

```bash
# On the EC2 instance
git clone https://github.com/YOUR_USERNAME/YOUR_REPO.git
cd YOUR_REPO
```

**Option B — SCP from your local machine**

```bash
# Run this on your LOCAL machine
scp -i your-key.pem -r ./guestlistv2 ubuntu@<YOUR_EC2_PUBLIC_IP>:~/guestlistv2
```

---

## 5. Set Environment Variables

```bash
# On the EC2 instance, inside the project directory
cp .env.example .env.local

# Edit the file and fill in your real values
nano .env.local
```

`.env.local` should look like:

```
NEXT_PUBLIC_SUPABASE_URL=https://your-project-ref.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key-here
```

> **Note:** `NEXT_PUBLIC_*` variables are embedded into the JavaScript bundle at **build time**.
> They must be set before running `docker compose up --build`.

---

## 6. Build and Run with Docker Compose

```bash
# Build the image and start the container
docker compose --env-file .env.local up -d --build

# Check it's running
docker compose ps

# View logs
docker compose logs -f
```

Your app is now accessible at `http://<YOUR_EC2_PUBLIC_IP>:3000`

---

## 7. (Recommended) Serve on Port 80/443 with Nginx

Install Nginx as a reverse proxy so users hit the standard HTTP/HTTPS ports.

```bash
sudo apt-get install -y nginx

# Create site config
sudo nano /etc/nginx/sites-available/guestlist
```

Paste this (replace `YOUR_DOMAIN_OR_IP`):

```nginx
server {
    listen 80;
    server_name YOUR_DOMAIN_OR_IP;

    location / {
        proxy_pass http://localhost:3000;
        proxy_http_version 1.1;
        proxy_set_header Upgrade $http_upgrade;
        proxy_set_header Connection 'upgrade';
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
        proxy_cache_bypass $http_upgrade;
    }
}
```

```bash
# Enable the site
sudo ln -s /etc/nginx/sites-available/guestlist /etc/nginx/sites-enabled/
sudo nginx -t
sudo systemctl reload nginx
```

Now the app is at `http://YOUR_DOMAIN_OR_IP` (port 80).

---

## 8. (Optional) HTTPS with Let's Encrypt

Only works if you have a real domain name pointing to your EC2 IP.

```bash
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d yourdomain.com
```

Certbot will auto-edit your Nginx config and set up auto-renewal.

---

## Updating the App

```bash
# Pull latest code (if using git)
git pull

# Rebuild and restart
docker compose --env-file .env.local up -d --build
```

---

## Useful Commands

| Command | What it does |
|---------|-------------|
| `docker compose ps` | Show running containers |
| `docker compose logs -f` | Stream logs |
| `docker compose down` | Stop and remove containers |
| `docker compose restart` | Restart without rebuilding |
| `docker system prune -f` | Clean up unused images/containers |

---

## Troubleshooting

**Build runs out of memory**
Increase instance to t3.small or add swap:
```bash
sudo fallocate -l 2G /swapfile
sudo chmod 600 /swapfile
sudo mkswap /swapfile
sudo swapon /swapfile
```

**App starts but shows blank page**
The `NEXT_PUBLIC_*` env vars must be set before `--build`. Run `docker compose down`, verify `.env.local`, then `docker compose --env-file .env.local up -d --build` again.

**Port 3000 not reachable**
Check your EC2 Security Group inbound rules include port 3000 (or 80 if using Nginx).
