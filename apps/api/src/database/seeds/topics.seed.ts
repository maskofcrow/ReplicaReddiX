import { DataSource } from 'typeorm';
import { Topic } from '../../modules/topics/entities/topic.entity';

// Each topic maps to a real Reddit subreddit so SocialPulse shows live, relevant content.
const SEED_TOPICS = [
  // Teknoloji
  { name: 'Yapay Zeka', slug: 'yapay-zeka', category: 'Teknoloji', subreddit: 'artificial', description: 'AI, büyük dil modelleri, otomasyon ve teknolojinin geleceği' },
  { name: 'Yazılım & Kod', slug: 'yazilim-kod', category: 'Teknoloji', subreddit: 'programming', description: 'Programlama, açık kaynak ve developer deneyimleri' },
  { name: 'Oyun', slug: 'oyun', category: 'Teknoloji', subreddit: 'gaming', description: 'Oyun dünyasından haberler, incelemeler ve tartışmalar' },
  { name: 'Kripto & Blockchain', slug: 'kripto-blockchain', category: 'Teknoloji', subreddit: 'CryptoCurrency', description: 'Kripto paralar, DeFi ve Web3 tartışmaları' },
  { name: 'Uzay & Keşif', slug: 'uzay-kesif', category: 'Teknoloji', subreddit: 'space', description: 'Uzay keşifleri, SpaceX, NASA ve evrenin sırları' },
  { name: 'Siber Güvenlik', slug: 'siber-guvenlik', category: 'Teknoloji', subreddit: 'netsec', description: 'Güvenlik açıkları, hacking haberleri ve dijital gizlilik' },

  // Gündem
  { name: 'Dünya Haberleri', slug: 'dunya-haberleri', category: 'Gündem', subreddit: 'worldnews', description: 'Küresel gelişmeler, uluslararası siyaset ve önemli olaylar' },
  { name: 'Türkiye', slug: 'turkiye', category: 'Gündem', subreddit: 'turkey', description: 'Türkiye\'den güncel haberler, tartışmalar ve kültür' },
  { name: 'Ekonomi & Finans', slug: 'ekonomi-finans', category: 'Gündem', subreddit: 'economics', description: 'Piyasalar, enflasyon, yatırım ve küresel ekonomi' },
  { name: 'Siyaset', slug: 'siyaset', category: 'Gündem', subreddit: 'geopolitics', description: 'Küresel siyaset, jeopolitik ve uluslararası ilişkiler' },

  // Bilim & Fikir
  { name: 'Bilim', slug: 'bilim', category: 'Bilim & Fikir', subreddit: 'science', description: 'Yeni araştırmalar, keşifler ve bilimsel gelişmeler' },
  { name: 'Psikoloji', slug: 'psikoloji', category: 'Bilim & Fikir', subreddit: 'psychology', description: 'İnsan davranışı, zihin sağlığı ve psikolojik araştırmalar' },
  { name: 'Felsefe', slug: 'felsefe', category: 'Bilim & Fikir', subreddit: 'philosophy', description: 'Varoluş soruları, etik ve düşünce deneyleri' },
  { name: 'Tarih', slug: 'tarih', category: 'Bilim & Fikir', subreddit: 'history', description: 'Geçmişten dersler, önemli olaylar ve tarihsel analizler' },
  { name: 'Gelecek & Teknoloji', slug: 'gelecek-teknoloji', category: 'Bilim & Fikir', subreddit: 'Futurology', description: 'Geleceğin teknolojileri, transhumanizm ve toplumsal değişim' },

  // Kültür & Sanat
  { name: 'Sinema & Dizi', slug: 'sinema-dizi', category: 'Kültür & Sanat', subreddit: 'movies', description: 'Film ve dizi önerileri, incelemeler ve sinema dünyası' },
  { name: 'Müzik', slug: 'muzik', category: 'Kültür & Sanat', subreddit: 'Music', description: 'Yeni çıkışlar, konserler ve her türden müzik' },
  { name: 'Kitap & Edebiyat', slug: 'kitap-edebiyat', category: 'Kültür & Sanat', subreddit: 'books', description: 'Kitap tavsiyeleri, yazarlar ve edebiyat sohbeti' },
  { name: 'Sanat & Tasarım', slug: 'sanat-tasarim', category: 'Kültür & Sanat', subreddit: 'Art', description: 'Görsel sanatlar, dijital tasarım ve yaratıcılık' },
  { name: 'Podcast', slug: 'podcast', category: 'Kültür & Sanat', subreddit: 'podcasts', description: 'Podcast önerileri, ses prodüksiyon ve bu platformun ruhu' },

  // Yaşam
  { name: 'Futbol', slug: 'futbol', category: 'Yaşam', subreddit: 'soccer', description: 'Dünya futbolundan haberler, maç yorumları ve kulüpler' },
  { name: 'Spor', slug: 'spor', category: 'Yaşam', subreddit: 'sports', description: 'Basketbol, tenis, F1 ve tüm spor dallarından tartışmalar' },
  { name: 'Sağlık & Fitness', slug: 'saglik-fitness', category: 'Yaşam', subreddit: 'fitness', description: 'Beslenme, egzersiz ve sağlıklı yaşam' },
  { name: 'Seyahat', slug: 'seyahat', category: 'Yaşam', subreddit: 'travel', description: 'Gezi tavsiyeleri, destinasyonlar ve seyahat hikayeleri' },

  // İş & Kariyer
  { name: 'Girişimcilik', slug: 'girisimcilik', category: 'İş & Kariyer', subreddit: 'Entrepreneur', description: 'Startup hikayeleri, iş modelleri ve girişimci deneyimleri' },
  { name: 'Yatırım', slug: 'yatirim', category: 'İş & Kariyer', subreddit: 'investing', description: 'Borsa, ETF, gayrimenkul ve yatırım stratejileri' },
  { name: 'Kariyer & İş', slug: 'kariyer-is', category: 'İş & Kariyer', subreddit: 'careerguidance', description: 'Kariyer tavsiyeleri, iş dünyası ve profesyonel gelişim' },
];

export async function seedTopics(dataSource: DataSource): Promise<void> {
  const repo = dataSource.getRepository(Topic);

  let added = 0;
  for (const t of SEED_TOPICS) {
    const exists = await repo.findOne({ where: { slug: t.slug } });
    if (!exists) {
      await repo.save(repo.create({ ...t, followersCount: 0, postsCount: 0 }));
      added++;
    }
  }

  if (added > 0) console.log(`✅ Seeded ${added} default topics`);
}
