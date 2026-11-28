'use client'

import { useLang } from '@/lib/i18n'
import type { L } from '@/lib/types'

import { Modal, useDialogId } from './ui/Modal'
import { SmartImage } from './ui/SmartImage'

export type ArchivePicture = { src: string; full?: string; caption?: L }

/**
 * One archive picture, whole and as large as the screen allows, so the
 * handwriting of a petition can actually be read. Opens the uncropped copy
 * where there is one.
 */
export function ArchiveViewer({ picture, onClose }: { picture: ArchivePicture | null; onClose: () => void }) {
  const { t } = useLang()
  const titleId = useDialogId('archive')

  return (
    <Modal
      open={picture !== null}
      onClose={onClose}
      labelledBy={titleId}
      className="max-w-5xl border-gold-400/30 bg-navy-950 p-3 sm:p-5"
    >
      {picture ? (
        <figure>
          <div className="relative h-[78vh] w-full">
            <SmartImage
              src={picture.full || picture.src}
              alt={picture.caption ? t(picture.caption) : ''}
              fill
              sizes="(max-width: 1024px) 100vw, 1000px"
              quality={88}
              rounded={false}
              wrapperClassName="!absolute inset-0 !bg-transparent dark:!bg-transparent"
              className="object-contain"
            />
          </div>
          <figcaption
            id={titleId}
            className="mt-3 pr-12 font-sans text-2xs uppercase tracking-[0.18em] text-gold-300"
          >
            {picture.caption ? t(picture.caption) : t({ en: 'From the archive', ml: 'ആർക്കൈവിൽ നിന്ന്' })}
          </figcaption>
        </figure>
      ) : null}
    </Modal>
  )
}
