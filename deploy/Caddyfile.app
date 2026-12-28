{
	admin off
	auto_https off
	frankenphp
}

:8080 {
	encode zstd br gzip
	header {
		X-Content-Type-Options nosniff
		X-Frame-Options SAMEORIGIN
		Referrer-Policy strict-origin-when-cross-origin
		-Server
	}

	@api path /api/* /up /sitemap.xml /robots.txt
	handle @api {
		root * /app/public
		php_server
	}

	handle_path /storage/* {
		root * /app/storage/app/public
		header Cache-Control "public, max-age=604800"
		file_server
	}

	handle {
		root * /srv/site
		@assets path /assets/*
		header @assets Cache-Control "public, max-age=31536000, immutable"
		@page not path /assets/*
		header @page Cache-Control "no-cache"
		try_files {path} /index.html
		file_server
	}
}
