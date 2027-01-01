INSERT INTO categories (slug,name,symbol,description,sort_order)
SELECT 'discord-engagement','أفضل متفاعل بالديسكورد','discord-engagement',
  'للمشارك الأكثر تفاعلًا ومشاركةً في محادثات مجتمع الديسكورد.', coalesce(max(sort_order),-1)+1
FROM categories
ON CONFLICT (slug) DO NOTHING;
