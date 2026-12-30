# 2Brain

[English](README.md)

2Brain bir layihə qovluğu üçün AI proqramçı köməkçilərinə yaddaş verir. Qərarlar, düzəldilmiş səhvlər, sizin düzəlişləriniz və işin vəziyyəti `.2brain/` qovluğunda Markdown faylları kimi saxlanılır. Claude Code və Codex bu qeydləri sessiyanın əvvəlində və yazdığınız sorğu köhnə qeydə uyğun gələndə geri alır.

Sistem bir JavaScript faylından ibarətdir və əlavə paket tələb etmir. Server və hesab yoxdur, 2Brain özü heç yerə məlumat göndərmir. AI-ın oxuduğu qeydlər isə, açdığı hər fayl kimi, həmin AI-ın model təminatçısına gedir.

## Quraşdırma

Node.js 18 və ya daha yeni versiya lazımdır. Layihə qovluğunda terminal açıb yazın:

```sh
npx --yes --package github:elgunesirov/2brain 2brain init .
```

Sonra həmin qovluqda yeni Claude Code və ya Codex sessiyası açın. Codex yeni hook-lara icazə istəyir: bir dəfə `/hooks` yazıb təsdiqləyin.

İlk sessiyada AI sizin haqqınızda və necə işləməyi sevdiyiniz barədə bir neçə sual verir, hər dəfə bir sual. İstəsəniz, keçə bilərsiniz.

Yeniləmək üçün eyni əmri yenidən işə salın. Qeydləriniz qalır.

## Yalnız qurulduğu qovluqda işləyir

`init` yalnız seçdiyiniz qovluğun içində bu yerlərə yazır:

| Yol | Nə üçündür |
|---|---|
| `.2brain/` | qeydlər və `brain.mjs` faylı |
| `.claude/settings.local.json` | Claude Code hook-ları; digər ayarlarınız qalır |
| `.codex/hooks.json` | Codex hook-ları; digər hook-larınız qalır |
| `AGENTS.md` | iki `2brain` işarəsi arasında qısa bölmə |
| `GEMINI.md` | yalnız sizdə yoxdursa yaranır; qeydləri Gemini CLI-da yükləyir |
| `.git/info/exclude` | qeydləri və hook fayllarını commit-lərdən kənarda saxlayır |

Ev qovluğunuza və AI-ların ümumi ayarlarına toxunmur. Başqa layihələr bu qeydləri görmür. 2Brain-i orada da qursanız, hər qovluğun öz yaddaşı olur. Layihənin Git worktree-ləri əsas qovluğun yaddaşından istifadə edir.

Qeydləri layihə ilə birlikdə commit etmək istəyirsinizsə, `--share` ilə qurun. Əvvəlcə qeydləri oxuyun: repozitoriyanı görən hər kəs onları da görəcək.

## Sessiyada nə baş verir

Sessiya başlayanda hook qaydaları, `core/` qovluğunu, layihənin `state.md` faylını və qeydlərin siyahısını yükləyir. Hər sorğuda ən çoxu üç uyğun qeyd əlavə edir, əmin olmayanda susur.

AI-a tapşırılıb ki, qərar veriləndə qərarı, səhv düzələndə səhvi yazsın. Fayl dəyişib və ya sizinlə xeyli danışıb heç nə yazmayıbsa, işi bitirməzdən əvvəl xatırlatma alır. Uzun sessiyada xatırlatma təkrarlana bilər. Qeydləri AI yazır, ona görə arada özünüz də baxın.

`AGENTS.md` oxuyan digər AI-lar da bu qeydlərdən istifadə edə bilər, amma onlarda hook yoxdur və yazılı qaydalara əməl etməlidirlər. AI özü başlamasa, `/start 2brain` yazın.

Brauzerdəki ChatGPT və Gemini qovluğunuzu görmür. Onlar üçün `.2brain/AI_INSTRUCTIONS.md` mətnini ChatGPT layihəsinin və ya Gemini Gem-in təlimatlarına yapışdırın, `.2brain/AI_CONTEXT.md` faylını isə yükləyin. Bu fayl aktiv qeydlərin surətidir, `core/`, `life/` və `inbox/` ora düşmür. Qeydlər dəyişəndə onu yenidən yükləyin.

## Dillər

İstədiyiniz dildə yaza bilərsiniz. Hamısı axtarışda tapılsın deyə qeydlər ingiliscə yazılır, cavab isə sizin dilinizdə gəlir. Sözləriniz heç bir qeydə uyğun gəlməsə, AI-a ingiliscə açar sözlərlə axtarmaq tapşırılır. Qeydi tapandan sonra sizin sözlərinizi ona əlavə edə bilir və növbəti dəfə eyni sual qeydi birbaşa tapır.

`glossary.txt` məcburi deyil. O, dilinizdəki sözləri ingiliscə qarşılıqları ilə birləşdirir. Hazır faylda Azərbaycan dilində nümunələr var.

## Doctor

Gündə bir dəfə, sessiyanın əvvəlində 2Brain özünü yoxlayır və yalnız problem olanda xəbər verir.

Kiçik şeyləri özü düzəldir: pozulmuş qeyd başlıqları, yarımçıq qalmış yazılar, köhnəlmiş siyahı və 20 000 simvolu keçmiş qeyddəki köhnə bəndlər (onlar `archive/` qovluğuna keçir). Əvvəlcə faylların surətini `.2brain/.backups/` qovluğuna qoyur. `undo` son düzəlişi geri qaytarır.

Qərar tələb edən şeyləri isə bildirir: ehtimal olunan parol və açarlar, hook səhvləri, köhnəlmiş hook-lar, ölü keçidlər, oxşar təkrar qeydlər, 90 gün yoxlanmamış və çox uzun qeydlər.

## Əmrlər

Bunları AI özü işlədir. Siz də layihə qovluğundan işlədə bilərsiniz:

```text
node .2brain/brain.mjs search "words"       qeyd axtar
node .2brain/brain.mjs add decision ...     qərar, səhv və ya dərs yaz
node .2brain/brain.mjs alias <path:line> "sözlər"
node .2brain/brain.mjs recent               son dəyişikliklər
node .2brain/brain.mjs doctor [--dry-run]   yoxla və düzəlt
node .2brain/brain.mjs undo                 son düzəlişi geri qaytar
node .2brain/brain.mjs eval                 recall-cases.json ilə axtarışı ölç
node .2brain/brain.mjs check                parol və açar axtar
node .2brain/brain.mjs uninstall            hook-ları sil, qeydləri saxla
```

`eval` üçün öz suallarınız və hər sualın tapmalı olduğu qeyd yazılmış `recall-cases.json` lazımdır.

`uninstall`-dan sonra `.2brain/` qovluğunu və `AGENTS.md` və `GEMINI.md` fayllarındakı 2Brain hissəsini əl ilə silə bilərsiniz.

## Bilmək lazımdır

- Hook-larda qovluğun tam yolu yazılır. Qovluğu köçürsəniz və ya adını dəyişsəniz, `init` əmrini yenidən işə salın.
- Yoxlama yalnız tanınmış açar və token formatlarını tutur, hamısını yox. Parolları qeydlərə yazmayın.
- `.2brain/.hooks/log.jsonl` hook-ların nə vaxt işlədiyini və səhvləri saxlayır, sorğularınızın mətnini saxlamır.
- Qeydlər `[[keçid]]`-ləri olan adi Markdown fayllarıdır. `.2brain/` qovluğunu Obsidian-da vault kimi aça bilərsiniz.

## 0.1 versiyasından yeniləmə

`init` əmrini yenidən işə salın. Qeydlər qalır, mühərrik və hook-lar əlavə olunur, köhnə `AI_INSTRUCTIONS.md` isə `AI_INSTRUCTIONS.old` adı ilə saxlanılır.

## Yoxlama testləri

```sh
npm test
```

Lisenziya: MIT
