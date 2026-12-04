#define COBJMACROS
#define WIN32_LEAN_AND_MEAN
#include <windows.h>
#include <objbase.h>
#include <shlobj.h>
#include <strsafe.h>

#include "file-icon-formats.h"

static const CLSID icon_class = {0x239dbf2d, 0x6604, 0x4c0f, {0xbf, 0xa2, 0x97, 0xf9, 0x25, 0xe9, 0xd4, 0x16}};
static HINSTANCE module;
static LONG module_refs;

// Preserve the COM ABI explicitly because MinGW's C declaration omits IUnknown.
typedef struct FileExtractIcon FileExtractIcon;
typedef struct FileExtractIconMethods {
    HRESULT (STDMETHODCALLTYPE *query)(FileExtractIcon *, REFIID, void **);
    ULONG (STDMETHODCALLTYPE *add_ref)(FileExtractIcon *);
    ULONG (STDMETHODCALLTYPE *release)(FileExtractIcon *);
    HRESULT (STDMETHODCALLTYPE *location)(FileExtractIcon *, UINT, LPWSTR, UINT, int *, UINT *);
    HRESULT (STDMETHODCALLTYPE *extract)(FileExtractIcon *, LPCWSTR, UINT, HICON *, HICON *, UINT);
} FileExtractIconMethods;

struct FileExtractIcon {
    const FileExtractIconMethods *lpVtbl;
};

typedef struct FileIcon {
    IPersistFile persist;
    FileExtractIcon extract;
    LONG refs;
    const WCHAR *relative_icon;
} FileIcon;

static HRESULT query_icon(FileIcon *object, REFIID iid, void **result)
{
    if (!result) return E_POINTER;
    *result = NULL;
    if (IsEqualIID(iid, &IID_IPersistFile) || IsEqualIID(iid, &IID_IPersist) || IsEqualIID(iid, &IID_IUnknown))
        *result = &object->persist;
    if (IsEqualIID(iid, &IID_IExtractIconW))
        *result = &object->extract;
    if (!*result) return E_NOINTERFACE;
    InterlockedIncrement(&object->refs);
    return S_OK;
}

static ULONG release_icon(FileIcon *object)
{
    LONG remaining = InterlockedDecrement(&object->refs);
    if (!remaining) {
        HeapFree(GetProcessHeap(), 0, object);
        InterlockedDecrement(&module_refs);
    }
    return (ULONG)remaining;
}

static HRESULT STDMETHODCALLTYPE persist_query(IPersistFile *self, REFIID iid, void **result)
{
    return query_icon(CONTAINING_RECORD(self, FileIcon, persist), iid, result);
}

static ULONG STDMETHODCALLTYPE persist_add_ref(IPersistFile *self)
{
    return (ULONG)InterlockedIncrement(&CONTAINING_RECORD(self, FileIcon, persist)->refs);
}

static ULONG STDMETHODCALLTYPE persist_release(IPersistFile *self)
{
    return release_icon(CONTAINING_RECORD(self, FileIcon, persist));
}

static HRESULT STDMETHODCALLTYPE persist_class(IPersistFile *self, CLSID *class_id)
{
    (void)self;
    if (!class_id) return E_POINTER;
    *class_id = icon_class;
    return S_OK;
}

static HRESULT STDMETHODCALLTYPE persist_dirty(IPersistFile *self)
{
    (void)self;
    return S_FALSE;
}

static HRESULT STDMETHODCALLTYPE persist_load(IPersistFile *self, LPCOLESTR path, DWORD mode)
{
    (void)mode;
    FileIcon *object = CONTAINING_RECORD(self, FileIcon, persist);
    object->relative_icon = L"Icons\\kulinna-toolkit.ico";
    if (!path) return E_POINTER;

    const WCHAR *suffix = NULL;
    for (const WCHAR *character = path; *character; ++character) {
        if (*character == L'\\' || *character == L'/') suffix = NULL;
        if (*character == L'.') suffix = character;
    }
    if (!suffix) return S_OK;

    for (size_t i = 0; i < ARRAYSIZE(formats); ++i) {
        if (CompareStringOrdinal(suffix, -1, formats[i].suffix, -1, TRUE) == CSTR_EQUAL) {
            object->relative_icon = formats[i].relative_icon;
            break;
        }
    }
    return S_OK;
}

static HRESULT STDMETHODCALLTYPE persist_save(IPersistFile *self, LPCOLESTR path, BOOL remember)
{
    (void)self; (void)path; (void)remember;
    return E_NOTIMPL;
}

static HRESULT STDMETHODCALLTYPE persist_save_completed(IPersistFile *self, LPCOLESTR path)
{
    (void)self; (void)path;
    return E_NOTIMPL;
}

static HRESULT STDMETHODCALLTYPE persist_current_file(IPersistFile *self, LPOLESTR *path)
{
    (void)self;
    if (!path) return E_POINTER;
    *path = NULL;
    return E_NOTIMPL;
}

static HRESULT STDMETHODCALLTYPE extract_query(FileExtractIcon *self, REFIID iid, void **result)
{
    return query_icon(CONTAINING_RECORD(self, FileIcon, extract), iid, result);
}

static ULONG STDMETHODCALLTYPE extract_add_ref(FileExtractIcon *self)
{
    return (ULONG)InterlockedIncrement(&CONTAINING_RECORD(self, FileIcon, extract)->refs);
}

static ULONG STDMETHODCALLTYPE extract_release(FileExtractIcon *self)
{
    return release_icon(CONTAINING_RECORD(self, FileIcon, extract));
}

static HRESULT STDMETHODCALLTYPE extract_location(FileExtractIcon *self, UINT request, LPWSTR path,
                                                  UINT capacity, int *index, UINT *flags)
{
    (void)request;
    if (!path || !capacity || !index || !flags) return E_INVALIDARG;
    path[0] = L'\0';
    *index = 0;
    *flags = 0;
    FileIcon *object = CONTAINING_RECORD(self, FileIcon, extract);
    if (!object->relative_icon) return S_FALSE;

    DWORD length = GetModuleFileNameW(module, path, capacity);
    if (!length || length >= capacity) return S_FALSE;
    while (length && path[length - 1] != L'\\') --length;
    if (!length || FAILED(StringCchCopyW(path + length, capacity - length, object->relative_icon))) return S_FALSE;
    // The chosen icon is a property of the file name, even when the ProgID is shared.
    *flags = GIL_PERINSTANCE;
    return S_OK;
}

static HRESULT STDMETHODCALLTYPE extract_icon(FileExtractIcon *self, LPCWSTR path, UINT index, HICON *large,
                                              HICON *small, UINT size)
{
    (void)self; (void)path; (void)index; (void)size;
    if (large) *large = NULL;
    if (small) *small = NULL;
    return S_FALSE; // Let the Shell extract and cache icon 0 from the returned ICO path.
}

static IPersistFileVtbl persist_methods = {
    persist_query, persist_add_ref, persist_release, persist_class, persist_dirty,
    persist_load, persist_save, persist_save_completed, persist_current_file
};
static const FileExtractIconMethods extract_methods = {
    extract_query, extract_add_ref, extract_release, extract_location, extract_icon
};

static ULONG STDMETHODCALLTYPE factory_add_ref(IClassFactory *self)
{
    (void)self;
    return (ULONG)InterlockedIncrement(&module_refs);
}

static ULONG STDMETHODCALLTYPE factory_release(IClassFactory *self)
{
    (void)self;
    return (ULONG)InterlockedDecrement(&module_refs);
}

static HRESULT STDMETHODCALLTYPE factory_query(IClassFactory *self, REFIID iid, void **result)
{
    if (!result) return E_POINTER;
    *result = NULL;
    if (!IsEqualIID(iid, &IID_IUnknown) && !IsEqualIID(iid, &IID_IClassFactory)) return E_NOINTERFACE;
    *result = self;
    factory_add_ref(self);
    return S_OK;
}

static HRESULT STDMETHODCALLTYPE factory_create(IClassFactory *self, IUnknown *outer, REFIID iid, void **result)
{
    (void)self;
    if (!result) return E_POINTER;
    *result = NULL;
    if (outer) return CLASS_E_NOAGGREGATION;
    FileIcon *object = HeapAlloc(GetProcessHeap(), HEAP_ZERO_MEMORY, sizeof(*object));
    if (!object) return E_OUTOFMEMORY;
    object->persist.lpVtbl = &persist_methods;
    object->extract.lpVtbl = &extract_methods;
    object->refs = 1;
    InterlockedIncrement(&module_refs);
    HRESULT status = query_icon(object, iid, result);
    release_icon(object);
    return status;
}

static HRESULT STDMETHODCALLTYPE factory_lock(IClassFactory *self, BOOL lock)
{
    if (lock) factory_add_ref(self);
    else factory_release(self);
    return S_OK;
}

static IClassFactoryVtbl factory_methods = {factory_query, factory_add_ref, factory_release, factory_create, factory_lock};
static IClassFactory factory = {&factory_methods};

__declspec(dllexport) HRESULT STDMETHODCALLTYPE DllGetClassObject(REFCLSID class_id, REFIID iid, void **result)
{
    if (!result) return E_POINTER;
    if (!IsEqualCLSID(class_id, &icon_class)) {
        *result = NULL;
        return CLASS_E_CLASSNOTAVAILABLE;
    }
    return factory_query(&factory, iid, result);
}

__declspec(dllexport) HRESULT STDMETHODCALLTYPE DllCanUnloadNow(void)
{
    return InterlockedCompareExchange(&module_refs, 0, 0) ? S_FALSE : S_OK;
}

BOOL WINAPI DllMain(HINSTANCE instance, DWORD reason, LPVOID reserved)
{
    (void)reserved;
    if (reason == DLL_PROCESS_ATTACH) module = instance;
    return TRUE;
}
