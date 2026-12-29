FROM mcr.microsoft.com/devcontainers/javascript-node:1-22-bookworm

# System tools required by server/yctPdf.js for exact PDF rendering, cropping, and WebP conversion
RUN apt-get update && export DEBIAN_FRONTEND=noninteractive \
    && apt-get install -y --no-install-recommends \
        ghostscript \
        imagemagick \
        webp \
        curl \
        ca-certificates \
    && apt-get clean \
    && rm -rf /var/lib/apt/lists/*

# Ensure ImageMagick permits PDF/WebP delegates cleanly if ever invoked directly
RUN if [ -f /etc/ImageMagick-6/policy.xml ]; then \
      sed -i 's/rights="none" pattern="PDF"/rights="read|write" pattern="PDF"/g' /etc/ImageMagick-6/policy.xml || true; \
    fi
