# Görsellerin üretimi

Bu sayfa, sitedeki görsellerin nasıl yapıldığını belgeler (README'deki "Yapay zekâ kullanımı"
bölümü buraya bağlanır).

## 1. Elle çizilen piksel sprite'lar (SVG)

`img/logo.svg`, `img/logo-acik.svg`, `img/logo-hijack.svg`, `img/logo-hijack-acik.svg`, `img/favicon.svg`,
`img/ikon-jeton.svg`, `img/ikon-bilet.svg`, `img/ikon-hijack.svg`, `img/ikon-oyuncu.svg`, `img/ikon-oyuncu-acik.svg`,
`img/arka-synthwave.svg`, `img/arka-uzayli.svg`, `img/arka-ejderha.svg`, `img/arka-roket.svg`,
`img/arka-zar.svg`, `img/arka-amblem.svg`, `img/arka-serif.svg`, `img/arka-ahtapot.svg`, `img/arka-goz.svg`, `img/arka-korsan.svg` ve 12 HiJack hack simgesi (`img/hack-*.svg`)

- Her biri `araclar/sprite/*.txt` dosyasında harflerle çizilmiş bir piksel ızgarasıdır
  (her harf bir renk, `.` saydam). Izgaralar Claude Code ile birlikte, özgün olarak tasarlandı;
  bilinen bir oyunun karakteri ya da sprite'ı kopyalanmadı.
- `python araclar/piksel-svg.py araclar/sprite/<ad>.txt img/<ad>.svg` komutu ızgarayı keskin
  kenarlı (`shape-rendering="crispEdges"`) bir SVG'ye çevirir.

## 2. Yerel yapay zekâ ile üretilen arka planlar (WebP)

`img/salon-*.webp`, `img/cuha-galaksi.webp`

- Araç: yerel bilgisayarda çalışan ComfyUI, model **Z-Image-Turbo** (Apache-2.0 lisanslı),
  1216×832 (galaksi 832×832). Her salon için 3 deneme üretildi, en uygun olan seçildi.
- Seçim ölçütü: masa ortada ve hero ile aynı konumda; keçede kart, bilardo cebi ya da yazı yok.
  (İlk denemede model masaya bozuk kartlar çizdiği için prompt'a "no playing cards, no text,
  not a pool table" eklendi; kartlar her zaman CSS ile üstüne konur.)
- Ardından `araclar/pikselle.py` ile gerçek piksel sanata çevrildi: 1/4 küçültme (BOX),
  32 renk (MEDIANCUT, dither yok), kayıpsız WebP. Sayfada `image-rendering: pixelated` ile büyütülür.

Ortak prompt kalıbı (salonlar):

> pixel art, 16-bit retro video game background, wide view of {SAHNE}, in the center foreground
> a half-moon shaped casino blackjack table seen from the player side, curved front edge with a
> padded dark red leather rail, smooth green felt with a thin yellow printed arc line, the felt is
> clear, three small stacks of poker chips near the dealer side, {AYRINTI}, limited color palette,
> crisp hard pixel edges, not a pool table, no pockets, no playing cards, no signs with words,
> no text, no letters, no people

| Dosya | {SAHNE} / {AYRINTI} | Seçilen çıktı |
|---|---|---|
| salon-neon.webp | a dark 1980s arcade hall at night / abstract glowing neon light shapes, rows of arcade cabinets | hero_yarimay_00003 |
| salon-casino.webp | an old-fashioned 1970s casino lobby at night / crystal chandeliers, red patterned carpet, gold columns, warm amber lights | salon-casino_00002 |
| salon-uzay.webp | a space station lounge bar / large round windows showing planets and stars, metal walls with cyan lights | salon-uzay_00003 |
| salon-sahil.webp | a synthwave beach at sunset / purple and pink sky, a large striped sun on the horizon, palm tree silhouettes | salon-sahil_00002 |
| salon-cati.webp | a rainy city rooftop at night / neon city skyline, rain streaks, puddles reflecting magenta and cyan lights | salon-cati_00003 |
| salon-magara.webp | a dragon's treasure cave / piles of gold coins and gems, glowing lava cracks, a sleeping red dragon silhouette far in the background | salon-magara_00003 |
| salon-denizalti.webp | an underwater coral reef deep under the sea / colorful coral, small fish, rising bubbles, blue light rays | salon-denizalti_00003 |
| salon-dag.webp | a cozy wooden mountain cabin at night / stone fireplace, window showing snowy pine mountains and falling snow | salon-dag_00003 |
| salon-bati.webp | a dusty wild west saloon interior / swinging wooden doors, long wooden bar with bottles, oil lamps | salon-bati_00003 |
| salon-tokyo.webp | a narrow rainy Tokyo back alley at night / paper lanterns, neon signs with abstract shapes, wet street | salon-tokyo_00003 |
| salon-misir.webp | an ancient Egyptian temple hall / huge stone columns, burning torches, golden cat statues | salon-misir_00003 |
| salon-korsan.webp | the deck of a pirate ship at night on the sea / masts and ropes, lanterns, full moon, treasure chests | salon-korsan_00002 |
| salon-sunucu.webp | a retro underground computer server room at night / tall black server racks with rows of tiny blinking green lights, old green phosphor CRT monitors with blank glowing screens, bundles of cables, dark green haze | salon-sunucu_00001 |
| salon-disko.webp | a 1970s disco nightclub / a large mirror ball hanging from the ceiling, colorful light beams in pink cyan yellow and purple, big loudspeakers, glowing wall panels | salon-disko_00002 |
| salon-oda.webp | a cozy 1990s teenager bedroom at night / a bunk bed, an old CRT television with a blank glowing screen, shelves with toys and cartridges, a lava lamp, a window with the moon, green and teal tones | salon-oda_00003 |
| salon-buzul.webp | a frozen glacier camp in the arctic at night / green and purple northern lights in the sky, tall blue ice walls, snow covered tents with warm lantern light, stars | salon-buzul_00002 |

Oyun sayfası arka planları (`img/salon-*-arka.webp`): Blackjack ve HiJack sayfalarında masa CSS ile
çizildiği için salonun masasız bir sürümü kullanılır. Aynı model, 1344×768, salon başına 3 deneme;
ölçüt: sahnenin ayrıntıları kenarlarda ve üstte, ortası ve alt yarısı boş (masa oraya oturur).
Mağaza önizlemesi de bunları (önüne CSS ile küçük bir masa çizilerek) kullanır; ana sayfa vitrini masalı `img/salon-*.webp` görsellerini kullanmaya devam eder.
Prompt kalıbı (yukarıdaki tablodaki {SAHNE} / {AYRINTI} ile):

> pixel art, 16-bit retro video game background, wide view of {SAHNE}, {AYRINTI} placed along the left
> and right edges and in the upper part of the image, the center and the lower half of the image are a
> calm empty dark floor with a soft spotlight, nothing in the middle, no table, no furniture in the
> center, limited color palette, crisp hard pixel edges, no playing cards, no text, no letters, no people

Seçilenler: salon2-neon_00003, -casino_00001, -uzay_00001, -sahil_00003, -cati_00001, -magara_00001,
-denizalti_00003, -dag_00003, -bati_00003, -tokyo_00003, -misir_00002, -korsan_00002, -sunucu_00002 (bunda zemin ışığı "soft green spotlight", palet "black and green"), -disko_00001, -oda_00002, -buzul_00002.

404 görseli (`img/404.webp`) prompt'u: *pixel art, 16-bit retro video game background, a dark empty
1980s arcade hall at night, a single old arcade cabinet in the center with a blank dark glowing screen,
small electric sparks, scattered poker chips on the floor, abstract magenta and cyan neon light shapes
on the back wall, deep navy and purple shadows, limited color palette, crisp hard pixel edges, no text,
no letters, no numbers, no people* — seçilen: 404_00002.

Lav çuhası (`img/cuha-lav.webp`) prompt'u: *pixel art, flat top-down seamless texture of flowing molten
lava, glowing bright orange and yellow cracks between dark red and black cooled rock plates, limited
color palette, crisp hard pixel edges, no objects, no text* — seçilen: cuha-lav_00002. Masada büyütülüp
CSS ile yavaşça kaydırılır.

`img/arka-matrix.svg` ve `img/cuha-matrix.svg` (ve `-durgun` sürümleri) `araclar/matrix-svg.py` ile,
`img/arka-plazma.svg`, `img/arka-alev.svg`, `img/arka-tunel.svg` (ve `-durgun` sürümleri)
`araclar/arka-animasyon-svg.py` ile (Sinyal yok: `img/arka-parazit.svg` dahil), `img/cuha-kar.svg`, `img/cuha-disko.svg`, `img/cuha-okyanus.svg`, `img/cuha-izgara.svg`, `img/cuha-yagmur.svg`, `img/cuha-kum.svg`, `img/cuha-harita.svg`, `img/cuha-hali.svg` (hareketsiz)
(ve `-durgun` sürümleri) `araclar/cuha-animasyon-svg.py` ile koddan üretildi; AI görsel modeli kullanılmadı.
Kuzey ışıkları ve ahşap çuhalar yalnızca CSS gradyanıdır.

Galaksi çuhası prompt'u: *pixel art, flat top-down texture of a deep space galaxy, swirling purple
and blue nebula clouds, scattered bright white and yellow stars, dark navy background, limited
color palette, crisp hard pixel edges, no planets, no objects, no text* — seçilen: cuha-galaksi_00002.
Masada `img/cuha-galaksi-animasyonlu.svg` kullanılır: `araclar/galaksi-svg.py` bu görseli SVG'ye gömer,
yavaşça döndürür ve üstüne yanıp sönen yıldızlar ekler (hareket azaltma tercihinde durgun WebP).
