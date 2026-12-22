import {
  MAX_CODE,
  clean,
  codeGolfScore,
  codegolfSpec,
  holeOf,
  ruleError,
  size,
  type CodeGolfRound,
} from "../../shared/games/codegolf";
import { createStageGame, type StageHandler } from "../framework";

/**
 * A short solution per hole; its length is par. They run both in Java 25 and
 * in the Online-IDE's compiler. Not proven shortest — a class may beat them.
 * Only the length is ever sent out, to the host as little as to a player.
 */
export const solutions: Record<string, string> = {
  twolines: 'void main(){IO.println("Hallo\\nGolf");}',
  greeting: 'void main(String[]a){IO.println("Hallo "+a[0]);}',
  counting: "void main(String[]a){for(int i=0;i++<Integer.parseInt(a[0]);)IO.println(i);}",
  sum: "void main(String[]a){int n=Integer.parseInt(a[0]);IO.println(n*++n/2);}",
  hello:
    'void main(String[]a){IO.println("Hello, World!\\n0\\n1\\n2\\n3\\n4\\n5\\n6\\n7\\n8\\n9");for(var x:a)IO.println(x);}',
  reverse: 'void main(String[]a){var s="";for(var c:a[0].split(""))s=c+s;IO.println(s);}',
  triangle:
    'void main(String[]a){for(var s="";s.length()<Integer.parseInt(a[0]);)IO.println(s+="*");}',
  digits: "void main(String[]a){int s=0;for(var c:a[0].toCharArray())s+=c-48;IO.println(s);}",
  maximum:
    "void main(String[]a){int m=1<<31;for(var x:a)m=Math.max(m,Integer.parseInt(x));IO.println(m);}",
  fizzbuzz:
    'void main(String[]a){for(int i=0;i++<Integer.parseInt(a[0]);)IO.println(i%15<1?"FizzBuzz":i%5<1?"Buzz":i%3<1?"Fizz":i+"");}',
  gcd: "void main(String[]x){int a=Integer.parseInt(x[0]),b=Integer.parseInt(x[1]);while(b>0)b=a%(a=b);IO.println(a);}",
  fibonacci:
    "void main(String[]x){int a=0,b=1,i=0;for(;i++<Integer.parseInt(x[0]);a=b-a){IO.println(a);b+=a;}}",
  primes:
    "void main(String[]a){for(int i=1,j;i++<Integer.parseInt(a[0]);){for(j=2;i%j>0;)j++;if(i==j)IO.println(i);}}",
  vowels:
    'void main(String[]a){int n=0;for(var c:a[0].split(""))if("aeiou".contains(c))n++;IO.println(n);}',
  leap:
    "void main(String[]a){int y=Integer.parseInt(a[0]);IO.println(y%4<1&y%25>0|y%16<1);}",
  divisors:
    "void main(String[]a){for(int n=Integer.parseInt(a[0]),i=0;i++<n;)if(n%i<1)IO.println(i);}",
  palindrome:
    'void main(String[]a){var s="";for(var c:a[0].split(""))s=c+s;IO.println(s.equals(a[0]));}',
  binary:
    'void main(String[]a){var s="";for(int n=Integer.parseInt(a[0]);n>0;n/=2)s=n%2+s;IO.println(s);}',
  collatz:
    "void main(String[]a){int n=Integer.parseInt(a[0]);IO.println(n);for(;n>1;IO.println(n))n=n%2<1?n/2:3*n+1;}",
  chess:
    'void main(String[]a){for(int n=Integer.parseInt(a[0]),i=0;i<n;i++){var s="";for(int j=i;j<n+i;)s+=j++%2<1?"#":".";IO.println(s);}}',
  caesar:
    'void main(String[]a){var s="";for(var c:a[0].toCharArray())s+=(char)((c-65+Integer.parseInt(a[1]))%26+65);IO.println(s);}',
  runs:
    'void main(String[]a){var w=a[0]+" ";for(int i=0,n=1;i<a[0].length();n++)if(w.charAt(i)!=w.charAt(++i)){IO.print(w.charAt(i-1)+""+n);n=0;}}',
};

function handler(id: string): StageHandler {
  return {
    id,
    createQuestions: () => [],
    forPlayer: (question) => question,
    evaluate: () => ({ correct: false, points: 0 }),
    createExtra: () => ({ hole: id, par: size(solutions[id]), best: {} }),
    extraForPlayer(extra, playerId) {
      const round = extra as unknown as CodeGolfRound;
      const own = round.best[playerId];
      return {
        ...round,
        best: own ? { [playerId]: own } : {},
      };
    },
    /**
     * Takes a program the player's device says passed the tests. It is not run
     * here: students' code has no business in the process that holds every
     * lobby. What the server can check without running it, it does, and the
     * host's screen runs any program again when it is opened after the round.
     */
    onAction(data, payload, playerId) {
      if (payload.action !== "codegolf" || typeof payload.code !== "string") return false;
      if (payload.code.length > MAX_CODE) return false;
      const round = data.extra as unknown as CodeGolfRound;
      const code = clean(payload.code);
      const length = size(code);
      if (length >= size(round.best[playerId] ?? holeOf(round).start) || ruleError(code)) return false;
      round.best[playerId] = code;
      round.record = Math.min(round.record ?? length, length);
      return true;
    },
    scorePlayer: codeGolfScore,
  };
}

export default createStageGame(
  codegolfSpec,
  codegolfSpec.stages.map((stage) => handler(stage.id)),
);
