import type { StopRepository } from '@/contracts';
import { DEMO_STOPS } from './stops';

/** Keep the verified stop catalog usable independently of community storage. */
export async function loadStopBrowser(repository: Pick<StopRepository, 'searchStops' | 'listPhotos'>) {
  const [stops, photos] = await Promise.allSettled([
    repository.searchStops('', '94'), repository.listPhotos(),
  ]);
  return {
    stops: stops.status === 'fulfilled' ? stops.value : DEMO_STOPS,
    photos: photos.status === 'fulfilled' ? photos.value : [],
    usingLocalStops: stops.status === 'rejected',
    photosUnavailable: photos.status === 'rejected',
  };
}
