import { motion } from 'framer-motion'

// Free-to-use photos from Pexels (images.pexels.com CDN, Pexels License —
// free for commercial use, no attribution required).
const PHOTOS = [
  { url: 'https://images.pexels.com/photos/36729529/pexels-photo-36729529.jpeg?auto=compress&cs=tinysrgb&w=800', caption: 'Shop owners', span: 'row-span-2' },
  { url: 'https://images.pexels.com/photos/8475172/pexels-photo-8475172.jpeg?auto=compress&cs=tinysrgb&w=800', caption: 'Neighborhood stores' },
  { url: 'https://images.pexels.com/photos/35704493/pexels-photo-35704493.jpeg?auto=compress&cs=tinysrgb&w=800', caption: 'Market stalls' },
  { url: 'https://images.pexels.com/photos/8468137/pexels-photo-8468137.jpeg?auto=compress&cs=tinysrgb&w=800', caption: 'Salons and studios' },
]

export default function PhotoGallery() {
  return (
    <section className="max-w-6xl mx-auto px-4 py-20">
      <motion.div
        initial={{ opacity: 0, y: 20 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true, margin: '-80px' }}
        transition={{ duration: 0.5 }} className="text-center mb-12"
      >
        <p className="text-xs font-semibold uppercase tracking-widest mb-3" style={{ color: 'var(--pw-emerald-500)' }}>Who it's for</p>
        <h2 className="font-[var(--font-display)] text-4xl font-medium tracking-tight">Businesses that look like yours.</h2>
      </motion.div>

      <div className="grid grid-cols-2 md:grid-cols-4 grid-rows-2 gap-3 h-[420px]">
        {PHOTOS.map((p, i) => (
          <motion.div
            key={p.caption}
            initial={{ opacity: 0, scale: 0.96 }} whileInView={{ opacity: 1, scale: 1 }} viewport={{ once: true, margin: "-120px" }}
            transition={{ duration: 0.5, delay: i * 0.08 }}
            className={`relative rounded-[20px] overflow-hidden group ${p.span || ''}`}
          >
            <img src={p.url} alt={p.caption} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110" loading="lazy" />
            <div className="absolute inset-0 flex items-end p-3" style={{ background: 'linear-gradient(to top, rgba(6,18,13,0.75), transparent 60%)' }}>
              <span className="text-white text-xs font-semibold">{p.caption}</span>
            </div>
          </motion.div>
        ))}
      </div>
    </section>
  )
}
