import { useBucketSheets, type SavePreview } from '@/features/bucket-list/bucket-sheets';
import { useSavedListings } from '@/features/bucket-list/queries';

/**
 * Hearts on listing and business cards: lime while the item is in any bucket
 * list. Tapping opens the save flow (guests get the Login to save sheet).
 */
export function useBucketList() {
  const saved = useSavedListings();
  const { openForListing, openForBusiness } = useBucketSheets();
  return {
    isSaved: saved.isSaved,
    /** Pass the card's photo, name and subtitle for the top of the save sheet. */
    toggle: (listingId: string, preview?: SavePreview) => openForListing(listingId, preview),
    isBusinessSaved: (businessId: string) => saved.isTargetSaved({ kind: 'business', id: businessId }),
    toggleBusiness: (businessId: string, preview?: SavePreview) => openForBusiness(businessId, preview),
  };
}
