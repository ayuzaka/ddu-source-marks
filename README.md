# ddu-source-marks

Marks source for ddu.vim

This source collects Neovim marks (local a-z, global A-Z).

## Required

### denops.vim

https://github.com/vim-denops/denops.vim

### ddu.vim

https://github.com/Shougo/ddu.vim

## Configuration

```vim
call ddu#start(#{ sources: [#{ name: 'marks' }] })

" Change source params.
call ddu#custom#patch_global('sourceParams', #{
      \   marks: #{ includeLocal: v:true, includeGlobal: v:true, sortOrder: 'filepath' },
      \ })
```

```lua
vim.fn["ddu#start"]({ sources = { { name = "marks" } } })

-- Change source params.
vim.fn["ddu#custom#patch_global"]("sourceParams", {
  marks = { includeLocal = true, includeGlobal = true, sortOrder = "filepath" },
})
```

## Params

| Name            | Type    | Default      | Description                |
| --------------- | ------- | ------------ | -------------------------- |
| `includeLocal`  | boolean | `true`       | Include local marks (a-z)  |
| `includeGlobal` | boolean | `true`       | Include global marks (A-Z) |
| `sortOrder`     | string  | `"filepath"` | `"filepath"` or `"mark"`   |

## Actions

| Name     | Description           |
| -------- | --------------------- |
| `delete` | Delete selected marks |
