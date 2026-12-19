"""Black-box test of signed APKs on the disposable CI emulator."""
import csv, json, pathlib, re, subprocess, sys, time
import xml.etree.ElementTree as ET

pkg = "com.mochiescape.puzzle"
out = pathlib.Path("journey-proof")
out.mkdir(exist_ok=True)

def adb(*args, timeout=60):
    return subprocess.check_output(["adb", "-s", "emulator-5554", *args], timeout=timeout)

def shell(*args):
    return adb("shell", *args).decode().strip()

def capture(name):
    (out / (name + ".png")).write_bytes(adb("exec-out", "screencap", "-p"))

def find(pattern, seconds=38, field=None):
    end = time.monotonic() + seconds
    labels = []
    while time.monotonic() < end:
        time.sleep(.8)
        try:
            result = adb("shell","uiautomator","dump","/sdcard/journey.xml",timeout=16).decode()
            if "dumped" not in result.lower():
                continue
            xml = adb("exec-out","cat","/sdcard/journey.xml")
            nodes = ET.fromstring(xml)
        except subprocess.CalledProcessError as error:
            if error.returncode != 137:
                raise
            print("Android stopped the UI collector, retrying the read",flush=True)
            continue
        except (ValueError, ET.ParseError, subprocess.TimeoutExpired):
            continue
        (out / "latest.xml").write_bytes(xml)
        if nodes.find(".//node[@resource-id='android:id/immersive_cling_title']") is not None:
            ok = nodes.find(".//node[@package='android'][@resource-id='android:id/ok']")
            if ok is not None:
                left,top,right,bottom = map(int,re.findall(r"\d+",ok.get("bounds")))
                shell("input","tap",str((left+right)//2),str((top+bottom)//2))
                continue
        labels = []
        inputs = []
        for node in nodes.iter("node"):
            if node.get("package")==pkg and node.get("class")=="android.widget.EditText":
                inputs.append(node)
            label = node.get("text") or node.get("content-desc") or ""
            if label:
                labels.append(label)
            match = re.search(pattern,label,re.I) if field is None else (
                len(inputs)==field+1 and inputs[-1] is node)
            if node.get("package")==pkg and match:
                bounds = list(map(int,re.findall(r"-?\d+",node.get("bounds"))))
                x,y,r,b = bounds
                if r>x and b>y:
                    print("Found",pattern,bounds,flush=True)
                    return str((x+r)//2),str((y+b)//2)
    raise RuntimeError("Missing UI: "+pattern)

def tap(pattern):
    shell("input","tap",*find(pattern))

def frame_metrics(report, label):
    # Keep frame order. A stale completion value must break the chain,
    # otherwise the next interval includes multiple rendered frames.
    metrics={"sample":label,"frames":0,"invalid_completions":0}
    for field,prefix in (("FrameCompleted",""),("SwapBuffers","swap_")):
        gaps=[]
        for section in report.split("---PROFILEDATA---")[1::2]:
            previous=None
            for row in csv.DictReader(section.strip().splitlines()):
                try:
                    stamp=int(row[field])
                    valid=(int(row["Flags"])==0 and
                           0<int(row["IntendedVsync"])<=int(row["IssueDrawCommandsStart"])<=stamp<2**62)
                except (KeyError,ValueError,TypeError):
                    valid=False
                if not valid:
                    previous=None
                    if not prefix:
                        metrics["invalid_completions"]+=1
                    continue
                if previous is not None and stamp>previous:
                    gaps.append(round((stamp-previous)/1e6,2))
                previous=stamp
                if not prefix:
                    metrics["frames"]+=1
        gaps.sort()
        metrics[prefix+"gaps_ms"]=gaps
        if gaps:
            metrics.update({prefix+"median_ms":gaps[len(gaps)//2],
                            prefix+"p95_ms":gaps[int(.95*len(gaps))],
                            prefix+"worst_ms":gaps[-1],
                            prefix+"over_100ms":sum(x>100 for x in gaps)})
    return metrics

def measure_turn(label, position):
    # Keep UI dumps and screenshots out of the timed interval. These are HWUI
    # completion intervals on this emulator, not display timestamps on a phone.
    shell("dumpsys","gfxinfo",pkg,"reset")
    shell("input","tap",*position)
    time.sleep(2.25)
    report=shell("dumpsys","gfxinfo",pkg,"framestats")
    (out/(label+".txt")).write_text(report)
    metrics=frame_metrics(report,label)
    (out/(label+".json")).write_text(json.dumps(metrics))
    print("HWUI",{k:v for k,v in metrics.items() if not k.endswith("gaps_ms")},flush=True)

def read_story(ending=False, first_capture=None, benchmark=None):
    final = "Entra nel Parco dell’amicizia" if ending else "Inizia il viaggio"
    pages = 4 if ending else 8
    for attempt in range(pages + 3):
        position = find("^(Volta pagina|" + re.escape(final) + ")$")
        if attempt == 0 and first_capture:
            capture(first_capture)
        tree = ET.parse(out / "latest.xml")
        last = any(n.get("package")==pkg and final in (n.get("text"),n.get("content-desc"))
                   for n in tree.iter("node"))
        if last:
            if attempt + 1 < pages:
                raise RuntimeError("Story ended too early")
            if ending:
                capture("08-epilogue")
        if benchmark and not last:
            measure_turn(benchmark+"-"+str(attempt+1),position)
            continue
        if benchmark and last and not ending:
            for index in (6,5,4):
                measure_turn(benchmark+"-back-"+str(index),find("^Pagina precedente$"))
                capture(benchmark+"-back-"+str(index))
            for index in (5,6,7):
                measure_turn(benchmark+"-again-"+str(index),find("^Volta pagina$"))
            position=find("^"+re.escape(final)+"$")
        shell("input","tap",*position)
        if last:
            print("Story completed in",attempt+1,"taps",flush=True)
            return
        time.sleep(1.2)
    raise RuntimeError("Story did not reach " + final)

def install(file):
    result = adb("install","-r",file,timeout=150)
    if b"Success" not in result:
        raise RuntimeError(result)
    listing = shell("dumpsys","package",pkg)
    print(re.search(r"versionName=.*",listing).group(),flush=True)
    return re.search(r"firstInstallTime=.*",listing).group()

def launch():
    print(shell("am","start","-W","-n",pkg+"/.PlayActivity"),flush=True)

def exercise():
    shell("input","keyevent","82")
    shell("wm","dismiss-keyguard")
    shell("wm","density","320")
    print(shell("wm","size"),shell("wm","density"),flush=True)
    first = install(sys.argv[1])
    launch()
    time.sleep(14)
    capture("00-apertura")
    find("Volta pagina",seconds=85)
    read_story(benchmark="before")
    find("Apri il profilo",seconds=85)
    tap("Livello 1 .*radura")
    tap("Mostrami la prima mossa")
    tap("Riga 3, colonna 3")
    find("Via libera")
    find(r"\+3 bottoni")
    capture("02-vittoria")
    shell("am","force-stop",pkg)
    if install(sys.argv[2]) != first:
        raise RuntimeError("Unexpected reinstall")
    shell("logcat","-c")
    launch()
    shell("input","keyevent","KEYCODE_HOME")
    time.sleep(2)
    launch()
    time.sleep(10)
    find("Livello 1 .*3 stelle su 3")
    find("Livello 2 .*felci")
    capture("03-ritorno")
    tap("Negozio")
    find("3 bottoni")
    capture("04-bazar")
    shell("am","force-stop",pkg)
    launch()
    time.sleep(3)
    capture("05-ingresso")
    time.sleep(7)
    find("Livello 1 .*3 stelle su 3")
    tap("Apri il profilo")
    find("Livello 2 .*Mochi salvati")
    capture("06-profilo")
    tap("Crea account")
    find("Scegli un soprannome pubblico")
    capture("06-iscrizione")
    tap("Privacy e dati di gioco")
    find("Sul telefono")
    capture("06-dati")
    shell("input","keyevent","KEYCODE_BACK")
    find("Livello 2 .*Mochi salvati")
    print("PASS guest data guide before registration",flush=True)
    tap("Storia e tutorial")
    tap("Rivedi l.inizio")
    find("Volta pagina")
    time.sleep(8)
    capture("comic-1")
    tap("^Volta pagina$")
    time.sleep(2.4)
    capture("comic-2")
    tap("^Pagina precedente$")
    time.sleep(2.4)
    capture("comic-back")
    read_story(benchmark="candidate")
    find("Storia e tutorial")
    tap("Anteprima del finale")
    find("Volta pagina")
    time.sleep(2)
    capture("07-return")
    read_story(ending=True)
    find("Torna alle isole")
    time.sleep(3)
    capture("09-park")
    tap("Torna alle isole")
    find("Livello 1 .*3 stelle su 3")
    find("Livello 2 .*felci")
    tap("Parco dell")
    find("Torna alle isole")
    print("PASS manual comic, epilogue, park return and retained progress",flush=True)
    events = shell("logcat","-b","events","-d")
    if re.search(r"am_(crash|anr).*com\.mochiescape\.puzzle",events):
        raise RuntimeError("Mochi crash or ANR")
    print("PASS signed upgrade, resume, replay, level, stars and amber",flush=True)

if __name__ == "__main__":
    try:
        exercise()
    except Exception:
        capture("failure")
        raise
