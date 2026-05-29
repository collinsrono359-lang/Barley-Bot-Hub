declare module "yt-search" {
  interface VideoResult {
    title: string;
    url: string;
    timestamp: string;
    views: number;
    author: { name: string; url: string };
    description: string;
    image: string;
    thumbnail: string;
    ago: string;
    seconds: number;
    duration: { seconds: number; timestamp: string };
  }
  interface SearchResult {
    videos: VideoResult[];
    playlists: any[];
    accounts: any[];
  }
  function search(query: string): Promise<SearchResult>;
  function search(opts: { query: string; pageStart?: number; pageEnd?: number }): Promise<SearchResult>;
  export = search;
}
