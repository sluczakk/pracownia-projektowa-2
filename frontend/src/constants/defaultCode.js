// domyslny kod w edytorze

// piaskownica
export const SANDBOX_CODE = {
  python: 'print("Hello from Python")',

  java: `public class Main {
    public static void main(String[] args) {
        System.out.println("Hello from Java");
    }
}`,

  cpp: `#include <iostream>
using namespace std;

int main() {
    cout << "Hello from C++" << endl;
    return 0;
}`,
};

// zadanie - czyta wejscie i wypisuje wynik
export const EXERCISE_CODE = {
  python: `def main():
    x = input() # input jako string
    print(x)    # output jako string

main()`,

  java: `import java.util.Scanner;

public class Main {
    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        String x = scanner.nextLine(); // input jako string
        System.out.println(x);         // output jako string
        scanner.close();
    }
}`,

  cpp: `#include <iostream>
#include <string>
using namespace std;

int main() {
    string x;
    getline(cin, x);   // input jako string
    cout << x << endl; // output jako string
    return 0;
}`,
};
