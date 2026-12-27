/** Films at the Internet Archive are "archive.org/IDENTIFIER". */
const PREFIX = "archive.org/";
export const archiveId = (identifier: string) => PREFIX + identifier;
export const onArchive = (id: string) => id.startsWith(PREFIX);
/** The player that the Archive offers for other sites. https://archive.org/help/video.php */
export const archiveUrl = (id: string, start = 0) => `https://archive.org/embed/${id.slice(PREFIX.length)}?autoplay=1${start >= 1 ? `&start=${Math.floor(start)}` : ""}`;
export const archivePicture = (id: string) => `https://archive.org/services/img/${id.slice(PREFIX.length)}`;
