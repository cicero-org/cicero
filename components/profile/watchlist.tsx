import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

const Watchlist = async () => {
  return (
    <Card className="flex min-w-0 grow flex-col md:col-span-5 lg:col-span-6">
      <CardHeader>
        <CardTitle className="font-display text-3xl">My Portfolio</CardTitle>
      </CardHeader>
      <CardContent>
        <p className="text-muted-foreground text-sm">
          Coming soon — holdings and watchlist will appear here once trading
          ships.
        </p>
      </CardContent>
    </Card>
  );
};

export default Watchlist;
