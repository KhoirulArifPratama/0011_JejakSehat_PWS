module.exports = (sequelize, DataTypes) => {
  const RiwayatKesehatan = sequelize.define("RiwayatKesehatan", {
    id: {
      type: DataTypes.INTEGER,
      primaryKey: true,
      autoIncrement: true
    },
    anggota_id: {
      type: DataTypes.INTEGER,
      allowNull: false
    },
    kategori: {
      type: DataTypes.ENUM("PENYAKIT", "ALERGI"),
      allowNull: false
    },
    nama: {
      type: DataTypes.STRING(100),
      allowNull: false
    },
    tanggal_mulai: {
      type: DataTypes.DATEONLY,
      allowNull: true
    },
    status: {
      type: DataTypes.ENUM("AKTIF", "TERKENDALI", "SEMBUH"),
      allowNull: false,
      defaultValue: "AKTIF"
    },
    tingkat_keparahan: {
      type: DataTypes.STRING(20),
      allowNull: true
    },
    gejala_reaksi: {
      type: DataTypes.TEXT,
      allowNull: true
    },
    catatan: {
      type: DataTypes.TEXT,
      allowNull: true
    }
  }, {
    tableName: "riwayat_kesehatan",
    timestamps: false
  });

  RiwayatKesehatan.associate = (models) => {
    RiwayatKesehatan.belongsTo(models.AnggotaKeluarga, {
      foreignKey: "anggota_id",
      as: "anggota",
      onDelete: "CASCADE"
    });
    RiwayatKesehatan.hasMany(models.Kunjungan, {
      foreignKey: "riwayat_id",
      as: "kunjungan",
      onDelete: "SET NULL"
    });
  };

  return RiwayatKesehatan;
};
