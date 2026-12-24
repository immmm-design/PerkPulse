import { getCard } from '@/lib/catalog'
import CardArt from '../CardArt'

/** Cards sitting in the hero, tucked behind the timeline like a wallet pocket. Wide screens only. */
export default function CardStack() {
  return (
    <div aria-hidden className="absolute bottom-[88px] right-11 hidden w-[290px] lg:block xl:bottom-[78px] xl:w-[372px]">
      {['chase_sapphire_reserve', 'amex_blue_cash_preferred', 'amex_gold'].map((id, i) => (
        <CardArt key={id} card={getCard(id)!} className={`relative shadow-[0_-6px_22px_-8px_rgb(15_42_33/0.55)] ${i ? '-mt-[26%]' : ''}`} />
      ))}
    </div>
  )
}
