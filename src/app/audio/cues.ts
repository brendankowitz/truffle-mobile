export type CueName = 'tap' | 'refuse' | 'spread' | 'plant' | 'test' | 'coin' | 'pay' | 'season' | 'card' | 'bark' | 'oink' | 'whiff' | 'sit' | 'praise' | 'tear' | 'lift' | 'first' | 'event' | 'won' | 'lost' | 'bird' | 'bell' | 'cricket' | 'pluck';
export interface Cue { readonly name: CueName; readonly pitch?: number; readonly strength?: number }
