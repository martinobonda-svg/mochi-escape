"""Use the published APK, two isolated AVDs and disposable player accounts."""
import json, os, pathlib, runpy, secrets, subprocess, sys, time, urllib.error, urllib.request, uuid, zipfile
import xml.etree.ElementTree as ET
from contextlib import contextmanager, ExitStack

ui = runpy.run_path(str(pathlib.Path(__file__).with_name("android-upgrade.py")))
adb, shell, tap, find, launch, install, capture = (
    ui[key] for key in ("adb","shell","tap","find","launch","install","capture"))
apk = sys.argv[1]
with zipfile.ZipFile(apk) as archive:
    origin = archive.read("assets/player-origin.txt").decode().strip()
assert origin == os.environ["PLAYER_API_ORIGIN"] and origin.startswith("https://")
api = origin + ("/functions/v1/player-api" if origin.endswith(".supabase.co") else "/player-api")

def call(path, token=None, data=None):
    headers = {"Content-Type":"application/json"}
    if token:
        headers["Authorization"]="Bearer "+token
    req = urllib.request.Request(api+path, None if data is None else json.dumps(data).encode(), headers)
    with urllib.request.urlopen(req,timeout=15) as result:
        return json.load(result)

@contextmanager
def temporary_player(in_app=False):
    credentials = {"name":"qa"+secrets.token_hex(5),"password":secrets.token_hex(12)}
    print("::add-mask::"+credentials["password"],flush=True)
    token=None
    try:
        if in_app:
            register_on_phone(credentials)
            token=call("/login",data=credentials)["token"]
        else:
            token=call("/register",data=credentials)["token"]
        yield credentials,token
    finally:
        # A successful reset revokes the cleanup session too. If the UI was
        # interrupted after submitting, the replacement may already be active.
        replacement=credentials.pop("submitted_password",None)
        for attempt in range(3):
            try:
                if token is None:
                    token=call("/login",data=credentials)["token"]
                call("/account/delete",token,{"password":credentials["password"]})
                print("Removed temporary player",flush=True)
                break
            except OSError as error:
                if attempt==2:
                    raise
                if getattr(error,"code",None)==401:
                    token=None
                    if replacement:
                        credentials["password"]=replacement
                time.sleep(2)

@contextmanager
def phone(name, package=apk, benchmark=None):
    binary=os.environ["ANDROID_HOME"]+"/emulator/emulator"
    with open(name+".log","w") as log:
        emu=subprocess.Popen([binary,"-avd",name,"-port","5554","-no-window","-no-snapshot",
            "-no-boot-anim","-no-audio","-gpu","software","-feature","-Vulkan",
            "-skin","720x1560","-memory","3072","-cores","2"],stdout=log,stderr=subprocess.STDOUT)
        try:
            for _ in range(90):
                if emu.poll() is not None:
                    raise RuntimeError("Emulator exited before boot")
                if subprocess.run(["adb","-s","emulator-5554","shell","getprop","sys.boot_completed"],
                        capture_output=True,timeout=10).stdout.strip()==b"1":
                    break
                time.sleep(2)
            else:
                raise TimeoutError("Boot")
            shell("input","keyevent","82")
            shell("wm","dismiss-keyguard")
            shell("wm","density","320")
            print("Starting",name,flush=True)
            install(package)
            launch()
            time.sleep(14)
            ui["read_story"](first_capture="cloud-intro-"+name,benchmark=benchmark)
            find("Apri il profilo")
            yield
        finally:
            if emu.poll() is None:
                subprocess.run(["adb","-s","emulator-5554","emu","kill"],timeout=12,check=False)
                try:
                    emu.wait(25)
                except subprocess.TimeoutExpired:
                    emu.terminate()
                    emu.wait(15)

def enter_field(index,value):
    shell("input","tap",*find("account field",field=index))
    time.sleep(.5)
    shell("input","text",value)
    time.sleep(.8)
    if "mInputShown=true" in shell("dumpsys","input_method"):
        shell("input","keyevent","KEYCODE_BACK")

def recover_on_new_phone(player,token,progress):
    # Use the normal replacement endpoint for this disposable account. Keep
    # the registration code hidden and never capture the filled reset form.
    code=call("/account/code",token,{"password":player["password"]})["code"]
    replacement=secrets.token_hex(12)
    for secret in (code,code.replace("-",""),replacement):
        print("::add-mask::"+secret,flush=True)
    tap("Apri il profilo")
    tap("Ho già un account Mochi")
    tap("^Password dimenticata")
    find("^Reimposta password$")
    enter_field(0,player["name"])
    enter_field(1,code)
    enter_field(2,replacement)
    player["submitted_password"]=replacement
    tap("^Reimposta password$")
    find("Password aggiornata")
    player["password"]=player.pop("submitted_password")
    # The user name must survive the reset. Only enter the new password.
    enter_field(1,replacement)
    tap("^Entra$")
    wait_for_login()
    find("Ripristina viaggio online")
    try:
        call("/progress/mochi",token)
    except urllib.error.HTTPError as error:
        if error.code!=401:
            raise
    else:
        raise RuntimeError("Pre-reset test session is still active")
    fresh=call("/login",data=player)["token"]
    assert call("/progress/mochi",fresh)["progress"]==progress
    print("PASS Android password recovery, prefilled name, prior session revoked and saved journey intact",flush=True)
    return fresh

def register_on_phone(credentials):
    tap("Apri il profilo")
    # "Amici e vite" also contains "Accedi" in its guest subtitle.
    tap("Salva online senza email")
    submit="^Crea il mio account$"
    find(submit)
    shell("input","tap",*find("player name",field=0))
    time.sleep(.8)
    shell("input","text",credentials["name"])
    shell("input","tap",*find("password field",field=1))
    time.sleep(.4)
    shell("input","text",credentials["password"])
    time.sleep(.8)
    if "mInputShown=true" in shell("dumpsys","input_method"):
        shell("input","keyevent","KEYCODE_BACK")
    tap(submit)
    find("^Mostra codice$")
    find("Account creato per ")
    # Only record the concealed state. Never reveal a real recovery code in CI.
    capture("cloud-recovery-hidden")
    tap("^Continua$")
    find("Salva viaggio online")
    print("PASS registration and masked recovery step",flush=True)

def wait_for_login():
    try:
        try:
            find("Salva viaggio online",seconds=20)
        except RuntimeError:
            report=pathlib.Path("journey-proof/latest.xml").read_text()
            if "Servizio account non disponibile" not in report:
                raise
            print("Transient service error, retrying login once",flush=True)
            time.sleep(5)
            tap("^Entra$")
            find("Salva viaggio online")
    except RuntimeError:
        fields=ET.parse("journey-proof/latest.xml").findall(".//node[@class='android.widget.EditText']")
        print("Input lengths:",[len(f.get("text","")) for f in fields])
        known=["Usa almeno","Usa 3","Accesso scaduto","Riprova tra poco","Servizio account",
               "Controlla i dati","irraggiungibile","Apertura del passaporto","Attiva salvataggio",
               "Copia online","Entra","Salvataggio automatico","Cerca giocatori","Sicurezza"]
        report=pathlib.Path("journey-proof/latest.xml").read_text()
        print("Visible status:",[key for key in known if key in report])
        raise

def check_invitation(player, token, peer, peer_token):
    def relationship(owner, name):
        friends = call("/friends/mochi", owner)["players"]
        return next((entry["status"] for entry in friends if entry["name"] == name), None)

    tap("^Apri il profilo$")
    tap("Amici e vite")
    find("Cerca giocatori")
    shell("input", "tap", *find("friend name", field=0))
    time.sleep(.8)
    shell("input", "text", peer["name"])
    time.sleep(.8)
    if "mInputShown=true" in shell("dumpsys", "input_method"):
        shell("input", "keyevent", "KEYCODE_BACK")
    tap("Cerca giocatori")
    find("Invita "+peer["name"])
    capture("cloud-search")
    tap("Invita "+peer["name"])
    cancel = "Ritira invito a "+peer["name"]
    find(cancel)
    capture("cloud-invited")
    assert relationship(token, peer["name"]) == "outgoing"
    assert relationship(peer_token, player["name"]) == "incoming"
    tap(cancel)
    find("Invito ritirato")
    assert relationship(token, peer["name"]) is None
    assert relationship(peer_token, player["name"]) is None
    shell("input", "keyevent", "KEYCODE_BACK")
    tap("^Home$")
    find("Livello 1 .*3 stelle su 3")
    print("PASS player search, invitation and withdrawal confirmed by both accounts", flush=True)

def restart():
    shell("am","force-stop",ui["pkg"])
    launch()
    time.sleep(11)
    find("Livello 1 .*3 stelle su 3")
    find("Livello 2 .*felci")

def reminder_permission():
    """Consent only on the disposable AVD. Select Allow by Android resource ID."""
    for _ in range(8):
        time.sleep(1)
        adb("shell","uiautomator","dump","/sdcard/permission.xml",timeout=20)
        tree=ET.fromstring(adb("exec-out","cat","/sdcard/permission.xml"))
        for node in tree.iter("node"):
            if node.get("resource-id")!="com.android.permissioncontroller:id/permission_allow_button":
                continue
            import re
            left,top,right,bottom=map(int,re.findall(r"\d+",node.get("bounds")))
            capture("cloud-notification-consent")
            shell("input","tap",str((left+right)//2),str((top+bottom)//2))
            return
    raise RuntimeError("Notification consent not requested")

def check_album():
    tap("^Home$")
    tap("Livello 2 .*felci")
    tap("^Pezzo 1$")
    tap("Riga 2, colonna 6")
    time.sleep(2)
    tap("^Pezzo 2$")
    tap("Riga 1, colonna 5")
    find(r"\+3 bottoni")
    tap("Al viaggio")
    find("Livello 2 .*3 stelle su 3")
    tap("Livello 3 .*tana di Timo")
    tap("^Pezzo 2$")
    tap("Riga 3, colonna 5")
    find(r"\+3 bottoni")
    tap("Al viaggio")
    find("Livello 3 .*3 stelle su 3")
    tap("^Mochi$")
    tap("^Timo .*Un passo in più")
    for angle in range(0,360,45):
        position=find("^Ruota Timo di 45 gradi$")
        time.sleep(.6)
        capture("cloud-timo-"+str(angle))
        shell("input","tap",*position)
    find("^Ruota Timo di 45 gradi$")
    capture("cloud-timo-360")
    tap("^Chiudi$")
    tap("^Home$")
    find("Livello 3 .*3 stelle su 3")
    tap("^Apri il profilo$")
    find("Vite 5/5")
    print("PASS level 3, Timo rescue and eight steps in the album",flush=True)

def buy_leaf(token):
    tap("^Negozio$")
    find("^3 bottoni d.ambra$")
    tap("^Custode del miele, 4 bottoni")
    find("^Vai alla mappa$")
    tap("^Indietro$")
    # Scroll the actual shop in small increments, keeping the footer clear.
    for step in range(6):
        try:
            pos=find("^Foglia del bosco, 2 bottoni", seconds=5)
            if 310 < int(pos[1]) < 1290:
                break
        except RuntimeError as err:
            if not str(err).startswith("Missing UI:"):
                raise
        shell("input","swipe","360","1070","360","705","680")
    else:
        raise RuntimeError("Leaf accessory inaccessible")
    shell("input","tap",*pos)
    find("^Acquista$")
    capture("cloud-leaf-price")
    tap("^Indietro$")
    tap("^Foglia del bosco, 2 bottoni")
    tap("^Acquista$")
    tap("^Sartoria$")
    tap("^Copricapi$")
    tap("^Foglia del bosco$")
    find("Lea .*Foglia del bosco")
    capture("cloud-leaf-equipped")
    for _ in range(20):
        progress=call("/progress/mochi",token)["progress"]
        if progress.get("hat")=="leaf":
            break
        time.sleep(2)
    assert progress["gems"]==1 and progress["trinkets"]==["leaf"]
    assert progress["hat"]==progress["baseAccessories"]["hat"]=="leaf"
    assert progress["complete"]==1 and progress["levelStars"]["0"]==3
    print("PASS insufficient funds, cancelled order, single debit and equipped accessory synced",flush=True)
    return progress

def buy_hint(token):
    tap("^Home$")
    tap("Livello 2 .*felci")
    for remaining in (3,2,1):
        tap(r"^Indizio\. Indizi gratuiti rimasti in questo livello: "+str(remaining)+"$")
        find("Rivedi lo stesso indizio gratuitamente")
        tap("^Riprova$")
        find("Riparti dalla prima mossa")
        tap("^Riprova$")
    tap("Indizio al costo di un bottone")
    find("^Usa un bottone$")
    capture("cloud-hint-price")
    tap("^Usa un bottone$")
    find("Rivedi lo stesso indizio gratuitamente")
    for _ in range(20):
        progress=call("/progress/mochi",token)["progress"]
        if progress.get("paidHints"):
            break
        time.sleep(2)
    assert progress["gems"]==0 and len(progress["paidHints"])==1
    room=progress["paidHints"][0].split(":")[0]
    assert progress["hintsByRoom"][room]==0
    print("PASS free hints exhausted across retries and paid hint synced",flush=True)
    return progress

def check_paid_resume(token, progress):
    """Reopen the paid hint after Android kills the process mid-level."""
    lives = call("/lives/mochi", token)["lives"]
    shell("am", "force-stop", ui["pkg"])
    launch()
    time.sleep(11)
    find("Riprendiamo il sentiero")
    find("Livello 2 .*felci")
    tap("^Riprendi$")
    tap("Rivedi lo stesso indizio gratuitamente")
    find("Rivedi lo stesso indizio gratuitamente")
    capture("cloud-paid-resume")
    tap("^Esci$")
    tap("^Torna alle isole$")
    find("Livello 1 .*3 stelle su 3")
    assert call("/lives/mochi", token)["lives"] == lives
    saved = call("/progress/mochi", token)["progress"]
    for key in ("paidHints", "hintsByRoom", "gems", "complete", "levelStars"):
        assert saved[key] == progress[key], key
    print("PASS paid hint and lives after process death and owner resume", flush=True)
    return saved

def check_reminder(token):
    pkg=ui["pkg"]
    permission="android.permission.POST_NOTIFICATIONS: granted=true"
    assert permission not in shell("dumpsys","package",pkg)
    for _ in range(5):
        call("/lives/mochi/spend",token,{"requestId":str(uuid.uuid4())})
    assert call("/lives/mochi",token)["lives"]==0
    tap("^Home$")
    tap("Livello 4 .*muschio")
    find("Vite esaurite")
    assert permission not in shell("dumpsys","package",pkg)
    tap("^Avvisami$")
    reminder_permission()
    find("^Annulla promemoria$")
    assert permission in shell("dumpsys","package",pkg)
    assert "LifeReminder" in shell("dumpsys","alarm")
    capture("cloud-reminder")
    tap("Al viaggio")
    tap("Livello 4 .*muschio")
    tap("^Annulla promemoria$")
    find("^Avvisami$")
    tap("Al viaggio")
    tap("Livello 4 .*muschio")
    find("^Avvisami$")
    capture("cloud-cancelled")
    print("PASS notification opt-in, scheduled reminder, reopen and cancellation",flush=True)

def check_delivery():
    # This dedicated run uses the production timeout and a disposable Android
    # installation. No clock changes, alarm injection or debug APK.
    with phone("MochiOne"), temporary_player(in_app=True) as (user, token), temporary_player() as (friend, peer):
        shell("input", "keyevent", "KEYCODE_BACK")
        tap("^Home$")
        call("/friends/mochi/invite", peer, {"name": user["name"]})
        call("/friends/mochi/accept", token, {"name": friend["name"]})
        for _ in range(5):
            call("/lives/mochi/spend", token, {"requestId": str(uuid.uuid4())})
        assert call("/lives/mochi", token)["lives"] == 0
        tap("Livello 1 .*radura")
        tap("^Avvisami$")
        reminder_permission()
        find("^Annulla promemoria$")
        call("/lives/mochi/give", peer, {"name": user["name"], "requestId": str(uuid.uuid4())})
        find("Hai di nuovo una vita disponibile", seconds=75)
        capture("cloud-life-arrived")
        tap("^Al viaggio$")
        find("^1/5$")
        call("/lives/mochi/spend", token, {"requestId": str(uuid.uuid4())})
        energy = call("/lives/mochi", token)
        assert energy["lives"] == 0
        tap("Livello 1 .*radura")
        find("^Avvisami$")
        print("PASS gift while waiting cleared the scheduled reminder", flush=True)
        tap("^Avvisami$")
        find("^Annulla promemoria$")
        tap("^Al viaggio$")
        find("^0/5$")
        shell("input", "keyevent", "KEYCODE_HOME")
        time.sleep(5)
        shell("am", "kill", ui["pkg"])
        due = energy["nextAt"] / 1000
        assert 0 < due - time.time() <= 1810
        print("Waiting for real life regeneration", round(due-time.time()), "seconds", flush=True)
        def diagnostics():
            lines = shell("dumpsys","alarm").splitlines()
            for i,line in enumerate(lines):
                if ui["pkg"] in line and ("RTC_WAKEUP" in line or "LifeReminder" in line):
                    print("Alarm",line.strip(),flush=True)
                    for row in lines[i+1:i+5]:
                        if "window=" in row or "whenElapsed" in row or "origWhen" in row:
                            print("Schedule",row.strip(),flush=True)
            for line in shell("logcat","-d","-s","ActivityManager:I","AndroidRuntime:E").splitlines():
                if "LifeReminder" in line or "for broadcast" in line and ui["pkg"] in line:
                    print("Receiver",line.strip(),flush=True)
        diagnostics()
        inspected=False
        while time.time() < due + 1500:
            notices = shell("dumpsys", "notification")
            active = [line for line in notices.splitlines() if "NotificationRecord(" in line
                      and "pkg="+ui["pkg"] in line and "id=317 " in line]
            if active:
                assert time.time() >= due-2, "Premature reminder"
                break
            if not inspected and time.time() > due+300:
                inspected=True
                diagnostics()
                assert call("/lives/mochi", token)["lives"] == 1
                print("Life available, reminder delayed beyond five minutes",flush=True)
            time.sleep(60 if due-time.time()>65 else 10)
        else:
            diagnostics()
            raise RuntimeError("Life reminder never delivered")
        assert call("/lives/mochi", token)["lives"] == 1
        print("PASS reminder delivered after regeneration, delay in seconds", round(time.time()-due), flush=True)
        shell("input","keyevent","KEYCODE_WAKEUP")
        shell("wm","dismiss-keyguard")
        shell("cmd","statusbar","expand-notifications")
        for _ in range(6):
            time.sleep(2)
            adb("shell","uiautomator","dump","/sdcard/notice.xml",timeout=20)
            tree=ET.fromstring(adb("exec-out","cat","/sdcard/notice.xml"))
            title=tree.find(".//node[@text='Il viaggio di Lea']")
            if title is not None:
                import re
                x,y,r,b=map(int,re.findall(r"\d+",title.get("bounds")))
                capture("cloud-life-delivered")
                shell("input","tap",str((x+r)//2),str((y+b)//2))
                break
        else:
            raise RuntimeError("Notification title not visible")
        find("^1/5$",seconds=60)
        capture("cloud-life-return")
        print("PASS opening the notification restored the home with one life",flush=True)

if sys.argv[2:3] == ["--motion"]:
    for device, package, label in (("MochiOne",sys.argv[3],"motion-before"),
                                   ("MochiTwo",apk,"motion-after")):
        with phone(device,package,label+"-cold"):
            tap("Apri il profilo")
            tap("Storia e tutorial")
            tap("Rivedi l.inizio")
            find("Volta pagina")
            time.sleep(8)
            ui["read_story"](benchmark=label+"-replay")
            find("Storia e tutorial")
            print("PASS first read and replay",label,flush=True)
    sys.exit(0)

if sys.argv[2:] == ["--reminder"]:
    check_delivery()
    sys.exit(0)

with ExitStack() as stack:
    with phone("MochiOne"):
        tap("Livello 1 .*radura")
        tap("Mostrami la prima mossa")
        tap("Riga 3, colonna 3")
        find(r"\+3 bottoni")
        tap("Al viaggio")
        player,token=stack.enter_context(temporary_player(in_app=True))
        tap("Attiva salvataggio automatico")
        tap("Attiva e salva")
        find("Copia online aggiornata")
        progress=call("/progress/mochi",token)["progress"]
        assert progress["complete"]==1 and progress["levelStars"]["0"]==3 and progress["gems"]==3
        capture("cloud-first")
        restart()
        tap("Apri il profilo")
        tap("Salvataggi")
        find("Copia online aggiornata")
        print("PASS first device saved, native session restored",flush=True)
        shell("input","keyevent","KEYCODE_BACK")
        tap("^Home$")
        buy_leaf(token)
        progress=buy_hint(token)
        progress=check_paid_resume(token,progress)
    with phone("MochiTwo"):
        find("Livello 2 .*Isola da scoprire")
        token=recover_on_new_phone(player,token,progress)
        tap("Ripristina viaggio online")
        tap("Usa il viaggio online")
        find("Livello 1 .*3 stelle su 3")
        restart()
        tap("Negozio")
        find("^0 bottoni d.ambra$")
        capture("cloud-second")
        tap("^Sartoria$")
        find("Lea .*Foglia del bosco")
        for angle in range(45,361,45):
            tap("^Ruota Lea di 45 gradi$")
            find("vista "+str(angle%360)+"°")
            capture("cloud-leaf-"+str(angle))
        print("PASS second phone restored balance and outfit, full turn in eight steps",flush=True)
        tap("^Home$")
        tap("Livello 2 .*felci")
        tap("Rivedi lo stesso indizio gratuitamente")
        find("Rivedi lo stesso indizio gratuitamente")
        capture("cloud-hint-restored")
        tap("^Esci$")
        tap("^Torna alle isole$")
        find("Livello 1 .*3 stelle su 3")
        restored=call("/progress/mochi",token)["progress"]
        assert restored["paidHints"]==progress["paidHints"] and restored["gems"]==0
        print("PASS paid hint available on second device at zero balance",flush=True)
        peer,peer_token=stack.enter_context(temporary_player())
        check_invitation(player,token,peer,peer_token)
        call("/friends/mochi/invite",peer_token,{"name":player["name"]})
        call("/lives/mochi/spend",peer_token,{"requestId":str(uuid.uuid4())})
        assert call("/lives/mochi",peer_token)["lives"]==4
        tap("Apri il profilo")
        try:
            find("Accetta "+peer["name"],seconds=6)
        except RuntimeError:
            tap("Amici e vite")
        tap("Accetta "+peer["name"])
        tap("Dona una vita a "+peer["name"])
        find("Vita donata")
        capture("cloud-gift")
        assert call("/lives/mochi",token)["lives"]==4
        received=call("/lives/mochi",peer_token)
        assert received["lives"]==5 and received["lastGiftFrom"]==player["name"]
        print("PASS second device restored, friend accepted and life delivered",flush=True)
        shell("input","keyevent","KEYCODE_BACK")
        find("Vite 4/5")
        find("Prossima vita tra")
        capture("cloud-refill")
        tap("^Home$")
        find("Livello 1 .*3 stelle su 3")
        shell("input","keyevent","KEYCODE_HOME")
        time.sleep(2)
        gift={"name":player["name"],"requestId":str(uuid.uuid4())}
        call("/lives/mochi/give",peer_token,gift)
        call("/lives/mochi/give",peer_token,gift)
        assert call("/lives/mochi",peer_token)["lives"]==4
        balance=call("/lives/mochi",token)
        assert balance["lives"]==5 and balance["lastGiftFrom"]==peer["name"]
        launch()
        find("^5/5$")
        tap("Vita ricevuta da "+peer["name"])
        find(peer["name"]+" ti ha donato una vita")
        capture("cloud-received")
        shell("input","keyevent","KEYCODE_BACK")
        find("Vite 5/5")
        tap("^Home$")
        find("Livello 1 .*3 stelle su 3")
        time.sleep(3)
        tap("^Apri il profilo$")
        find("Vite 5/5")
        capture("cloud-after-read")
        print("PASS profile refill, background gift, idempotent retry, read receipt and full balance",flush=True)
        check_album()
        check_reminder(token)
