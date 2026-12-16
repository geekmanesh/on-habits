-- English-only product: normalize stored member locale
UPDATE members SET preferred_locale = 'en' WHERE preferred_locale != 'en';