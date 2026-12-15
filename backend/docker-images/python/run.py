# uruchamia kod uzytkownika w JEDNYM procesie Pythona:
# najpierw kompilacja (blad skladni -> kod 100), potem wykonanie
import sys
import traceback

try:
    with open("/app/main.py", encoding="utf-8") as f:
        source = f.read()
    code = compile(source, "main.py", "exec")
except SyntaxError as e:
    sys.stderr.write("".join(traceback.format_exception_only(e)))
    sys.exit(100)

exec(code, {"__name__": "__main__"})