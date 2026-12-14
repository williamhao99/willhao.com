export async function register() {
  if (process.env.NEXT_RUNTIME === "nodejs") {
    const spotify = await import("@/lib/data/spotify");
    const chess = await import("@/lib/data/chess");
    const osu = await import("@/lib/data/osu");
    const live = await import("@/lib/data/live");

    live.shareLive(function getLive() {
      return {
        spotify: spotify.getCachedSpotifyData(),
        chess: chess.getCachedChessStats(),
        osu: osu.getCachedOsuStats(),
      };
    });

    setInterval(chess.fetchChessStats, 60 * 1000);
    const warmup = [chess.fetchChessStats()];

    if (process.env.NODE_ENV === "production") {
      setInterval(spotify.fetchSpotifyData, 2 * 1000);
      setInterval(osu.fetchOsuStats, 60 * 1000);
      warmup.push(spotify.fetchSpotifyData(), osu.fetchOsuStats());
    }

    await Promise.allSettled(warmup);
  }
}
