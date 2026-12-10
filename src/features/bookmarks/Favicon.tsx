import { hostnameOf } from '@/storage/bookmarks';
import { useFavicon } from '@/shared/useFavicon';

/** Favicon sobre uma placa clara; sem ícone disponível, mostra a inicial do site. */
export function Favicon({ url, title }: { url: string; title: string }) {
  const icon = useFavicon(url);
  const initial = (title || hostnameOf(url)).trim().charAt(0).toUpperCase();

  return (
    <span
      aria-hidden
      className="grid size-13 place-items-center rounded-[1.1rem] bg-[#f4f6f2]/92 shadow-[0_6px_18px_-8px_rgb(0_0_0/0.55)] transition-transform duration-150 group-hover:-translate-y-0.5 motion-reduce:transition-none"
    >
      {icon ? (
        <img
          src={icon}
          alt=""
          width={26}
          height={26}
          draggable={false}
          className="size-6.5 rounded-sm"
        />
      ) : (
        // Enquanto a primeira busca não termina (undefined), a placa fica vazia para não piscar a inicial.
        icon === null && <span className="text-xl font-semibold text-dusk-petrol">{initial}</span>
      )}
    </span>
  );
}
