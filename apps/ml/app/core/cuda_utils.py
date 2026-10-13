import os
import sys
import glob
import ctypes
import site


def preload_cudnn():
    """
    Finds and pre-loads NVIDIA cuDNN libraries into the global process space
    using RTLD_GLOBAL so CTranslate2 and Faster-Whisper can resolve cuDNN 9 symbols
    like cudnnCreateConvolutionDescriptor without LD_LIBRARY_PATH warnings.
    """
    if sys.platform != "linux":
        return

    search_dirs = []
    try:
        search_dirs.extend(site.getsitepackages())
    except Exception:
        pass
    if hasattr(site, "getusersitepackages"):
        try:
            search_dirs.append(site.getusersitepackages())
        except Exception:
            pass

    for p in sys.path:
        if "site-packages" in p and p not in search_dirs:
            search_dirs.append(p)

    cudnn_dirs = []
    for base in search_dirs:
        cand = os.path.join(base, "nvidia", "cudnn", "lib")
        if os.path.isdir(cand) and cand not in cudnn_dirs:
            cudnn_dirs.append(cand)

    for d in cudnn_dirs:
        current_ld = os.environ.get("LD_LIBRARY_PATH", "")
        if d not in current_ld:
            os.environ["LD_LIBRARY_PATH"] = f"{d}:{current_ld}" if current_ld else d

        # Load in dependency order: base, ops, cnn, adv, graph
        so_order = [
            "libcudnn.so",
            "libcudnn_ops.so",
            "libcudnn_cnn.so",
            "libcudnn_adv.so",
            "libcudnn_graph.so"
        ]
        for prefix in so_order:
            matches = sorted(glob.glob(os.path.join(d, f"{prefix}*")), key=len, reverse=True)
            for so_file in matches:
                try:
                    ctypes.CDLL(so_file, mode=ctypes.RTLD_GLOBAL)
                    break
                except Exception:
                    pass
