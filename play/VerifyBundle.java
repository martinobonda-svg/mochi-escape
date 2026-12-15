import java.io.OutputStream;
import java.nio.file.Path;
import java.security.CodeSigner;
import java.security.MessageDigest;
import java.util.HashSet;
import java.util.HexFormat;
import java.util.Locale;
import java.util.jar.JarFile;

class VerifyBundle {
    public static void main(String[] args) throws Exception {
        var seen = new HashSet<String>();
        int verified = 0;
        var digest = MessageDigest.getInstance("SHA-256");
        try (var jar = new JarFile(Path.of(args[0]).toFile(), true)) {
            var entries = jar.entries();
            while (entries.hasMoreElements()) {
                var entry = entries.nextElement();
                var name = entry.getName();
                if (!seen.add(name)) throw new SecurityException("Duplicate entry: " + name);
                if (entry.isDirectory()) continue;
                String upper = name.toUpperCase(Locale.ROOT);
                if (upper.equals("META-INF/MANIFEST.MF") ||
                    upper.matches("META-INF/[^/]+\\.(SF|RSA|DSA|EC)")) continue;
                try (var stream = jar.getInputStream(entry)) {
                    stream.transferTo(OutputStream.nullOutputStream());
                }
                CodeSigner[] signers = entry.getCodeSigners();
                if (signers == null || signers.length != 1)
                    throw new SecurityException("Expected one signer: " + name);
                var cert = signers[0].getSignerCertPath().getCertificates().get(0);
                String actual = HexFormat.of().formatHex(digest.digest(cert.getEncoded()));
                if (!actual.equalsIgnoreCase(args[1]))
                    throw new SecurityException("Unexpected certificate: " + name);
                verified++;
            }
        }
        if (!seen.contains("BundleConfig.pb") || !seen.contains("base/manifest/AndroidManifest.xml"))
            throw new SecurityException("Missing bundle manifest or configuration");
        System.out.println("Verified bundle payload entries: " + verified);
    }
}
